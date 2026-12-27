import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';

export type WireRole = 'power' | 'ground' | 'i2c_sda' | 'i2c_scl' | 'signal';

export interface PinWire {
  modulePin: string;
  mcuPin: string;
  role: WireRole;
  color: string;
}

export interface ConnectedModule {
  id: string;
  blockType: string;
  title: string;
  supply: string;
  note: string;
  wires: PinWire[];
}

interface RawBlockNode {
  type?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: RawBlockNode; shadow?: RawBlockNode }>;
  next?: { block?: RawBlockNode };
}

const SIGNAL_COLORS = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#0284C7', '#BE185D', '#059669'];
const COLOR_VCC = '#DC2626';
const COLOR_GND = '#334155';
const COLOR_SDA = '#0284C7';
const COLOR_SCL = '#7C3AED';

function collectBlocks(workspaceState: Record<string, unknown>): RawBlockNode[] {
  const result: RawBlockNode[] = [];

  const visit = (node?: RawBlockNode) => {
    if (!node || typeof node !== 'object') return;
    if (node.type) {
      result.push(node);
    }
    if (node.inputs) {
      for (const inp of Object.values(node.inputs)) {
        if (inp?.block) visit(inp.block);
        else if (inp?.shadow) visit(inp.shadow);
      }
    }
    if (node.next?.block) {
      visit(node.next.block);
    }
  };

  const blocksRoot = (workspaceState as { blocks?: { blocks?: RawBlockNode[] } }).blocks;
  if (Array.isArray(blocksRoot?.blocks)) {
    for (const top of blocksRoot.blocks) {
      visit(top);
    }
  }
  return result;
}

function formatMcuPin(pin: string, board: BoardConfig): string {
  if (pin === '3.3V' || pin === '5V' || pin === 'VCC' || pin === 'GND') return pin;
  if (board.group === 'arduino') {
    return /^A\d+$/i.test(pin) ? pin.toUpperCase() : `D${pin}`;
  }
  if (board.group === 'rp2') {
    return pin === 'LED' ? 'LED (Onboard)' : `GP${pin}`;
  }
  if (board.group === 'stm32') {
    return /^([ABC]\d+)$/i.test(pin) ? `P${pin.toUpperCase()}` : pin;
  }
  return /^\d+$/.test(pin) ? `GPIO ${pin}` : pin;
}

export function extractWiringConnections(
  workspaceState: Record<string, unknown>,
  board: BoardConfig,
  lang: Language = 'vi',
): ConnectedModule[] {
  const isEn = lang === 'en';
  const L = (vi: string, en: string) => (isEn ? en : vi);
  const vLogic = board.group === 'arduino' && board.id !== 'arduino-uno-r4' ? '5V' : '3.3V';

  const blocks = collectBlocks(workspaceState);
  const map = new Map<string, ConnectedModule>();
  let colorIdx = 0;
  const nextColor = () => {
    const c = SIGNAL_COLORS[colorIdx % SIGNAL_COLORS.length];
    colorIdx += 1;
    return c;
  };

  const defaultOut = board.digitalOutputPins[0]?.value ?? board.ledPin;
  const defaultIn = board.digitalInputPins[0]?.value ?? '0';
  const defaultPwm = board.pwmPins[0]?.value ?? defaultOut;
  const defaultAdc = board.adcPins[0]?.value ?? '0';
  const sdaPin = formatMcuPin(board.defaultI2c.sda, board);
  const sclPin = formatMcuPin(board.defaultI2c.scl, board);

  const addI2cModule = (key: string, blockType: string, title: string, addr: string, note: string) => {
    if (map.has(key)) return;
    map.set(key, {
      id: key,
      blockType,
      title: `${title} (${addr})`,
      supply: vLogic,
      note,
      wires: [
        { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
        { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
        { modulePin: 'SDA', mcuPin: sdaPin, role: 'i2c_sda', color: COLOR_SDA },
        { modulePin: 'SCL', mcuPin: sclPin, role: 'i2c_scl', color: COLOR_SCL },
      ],
    });
  };

  const add3WireSensor = (
    key: string,
    blockType: string,
    title: string,
    sigName: string,
    rawPin: string,
    supply: string,
    note: string,
  ) => {
    if (map.has(key)) return;
    map.set(key, {
      id: key,
      blockType,
      title,
      supply,
      note,
      wires: [
        { modulePin: 'VCC', mcuPin: supply, role: 'power', color: COLOR_VCC },
        { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
        { modulePin: sigName, mcuPin: formatMcuPin(rawPin, board), role: 'signal', color: nextColor() },
      ],
    });
  };

  for (const b of blocks) {
    const type = b.type ?? '';
    const f = (name: string, fallback: string) => String(b.fields?.[name] ?? fallback);

    switch (type) {
      case 'esp32_builtin_led': {
        const key = 'builtin_led';
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: L('LED tích hợp trên mạch', 'Onboard Built-in LED'),
            supply: 'Onboard',
            note: L(
              `Đã nối sẵn nội bộ tại chân ${formatMcuPin(board.ledPin, board)}${board.ledActiveLow ? ' (kích mức THẤP)' : ''}. Không cần cắm dây ngoài.`,
              `Internally wired to ${formatMcuPin(board.ledPin, board)}${board.ledActiveLow ? ' (active-low)' : ''}. No external wire needed.`,
            ),
            wires: [
              {
                modulePin: 'LED',
                mcuPin: formatMcuPin(board.ledPin, board),
                role: 'signal',
                color: nextColor(),
              },
            ],
          });
        }
        break;
      }

      case 'esp32_digital_write':
      case 'esp32_pwm_write': {
        const pin = f('PIN', type === 'esp32_pwm_write' ? defaultPwm : defaultOut);
        const key = `gpio_out_${pin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title:
              type === 'esp32_pwm_write'
                ? L(`Ngõ ra PWM / LED (${pin})`, `PWM Output / LED (${pin})`)
                : L(`Ngõ ra Digital / Relay (${pin})`, `Digital Output / Relay (${pin})`),
            supply: vLogic,
            note: L(
              'Nếu đấu LED đơn, nhớ mắc nối tiếp điện trở hạn dòng 220Ω – 330Ω về GND.',
              'For a bare LED, add a 220Ω – 330Ω current-limiting resistor in series to GND.',
            ),
            wires: [
              { modulePin: 'IN / +', mcuPin: formatMcuPin(pin, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND / -', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_digital_read': {
        const pin = f('PIN', defaultIn);
        add3WireSensor(
          `dig_in_${pin}`,
          type,
          L(`Ngõ vào Digital (${pin})`, `Digital Input (${pin})`),
          'OUT',
          pin,
          vLogic,
          L('Đảm bảo mức tín hiệu ngõ vào không vượt quá điện áp logic của mạch.', 'Ensure input signal voltage matches MCU logic level.'),
        );
        break;
      }

      case 'esp32_button_pressed': {
        const pin = f('PIN', defaultIn);
        const key = `btn_${pin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: L(`Nút nhấn (${pin})`, `Push Button (${pin})`),
            supply: 'PULL_UP',
            note: L(
              'Đã bật điện trở kéo lên nội bộ (PULL_UP): chỉ cần nối 2 chân nút nhấn giữa chân GPIO và GND.',
              'Internal PULL_UP enabled: wire the button directly between the GPIO pin and GND.',
            ),
            wires: [
              { modulePin: 'PIN 1', mcuPin: formatMcuPin(pin, board), role: 'signal', color: nextColor() },
              { modulePin: 'PIN 2', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_servo_angle': {
        const pin = f('PIN', defaultPwm);
        add3WireSensor(
          `servo_${pin}`,
          type,
          L(`Động cơ Servo SG90/MG996`, `Servo Motor SG90/MG996`),
          'PWM (Cam/Vàng)',
          pin,
          '5V',
          L(
            'Dây Đỏ nối 5V, Nâu/Đen nối GND, Cam/Vàng nối chân PWM. Nếu dùng nhiều Servo nên cấp nguồn 5V ngoài (chung GND).',
            'Red to 5V, Brown/Black to GND, Orange/Yellow to PWM. Use external 5V (shared GND) for multiple servos.',
          ),
        );
        break;
      }

      case 'esp32_adc_read': {
        const pin = f('PIN', defaultAdc);
        add3WireSensor(
          `adc_${pin}`,
          type,
          L(`Biến trở / Ngõ vào Analog`, `Potentiometer / Analog In`),
          'OUT',
          pin,
          vLogic,
          L(`Điện áp chân Analog tối đa ${vLogic}.`, `Max analog input voltage is ${vLogic}.`),
        );
        break;
      }

      case 'esp32_joystick_read': {
        const pin = f('PIN', defaultAdc);
        add3WireSensor(
          `joy_${pin}`,
          type,
          L(`Trục Joystick (${pin})`, `Joystick Axis (${pin})`),
          'VRx / VRy',
          pin,
          vLogic,
          L('Cấp nguồn VCC theo mức ADC của vi điều khiển để tâm cần gạt nằm ở mức giữa.', 'Power Joystick VCC at MCU logic voltage so center position reads mid-scale.'),
        );
        break;
      }

      // --- OLED & LCD I2C ---
      case 'esp32_oled_init':
      case 'esp32_oled_text':
      case 'esp32_oled_shape':
      case 'esp32_oled_clear':
      case 'esp32_oled_invert': {
        const addr = b.fields?.['ADDR'] ? String(b.fields['ADDR']) : '0x3C';
        addI2cModule(
          'oled_ssd1306',
          type,
          'OLED SSD1306',
          addr,
          L('Màn hình OLED I2C 4 chân (VCC, GND, SCL, SDA) dùng chung bus I2C.', '4-pin I2C OLED shares the SDA/SCL bus.'),
        );
        break;
      }

      case 'esp32_lcd_init':
      case 'esp32_lcd_print':
      case 'esp32_lcd_clear':
      case 'esp32_lcd_backlight': {
        const addr = b.fields?.['ADDR'] ? String(b.fields['ADDR']) : '0x27';
        const lcdTitle = b.fields?.['SIZE'] === '20x4' ? 'LCD 2004 I2C' : 'LCD 1602 I2C';
        addI2cModule(
          'lcd_i2c',
          type,
          lcdTitle,
          addr,
          L(
            'LCD I2C thường cần nguồn 5V để chữ hiển thị rõ nét; nhớ chỉnh biến trở xanh sau mạch nếu chưa thấy chữ.',
            'I2C LCD usually needs 5V VCC for crisp contrast; adjust the blue potentiometer on the backpack if blank.',
          ),
        );
        break;
      }

      // --- I2C Market Sensors ---
      case 'esp32_bmp280_read':
        addI2cModule('bmp280', type, 'BMP280 / BME280', f('ADDR', '0x76'), L('Cảm biến áp suất & nhiệt độ I2C (3.3V).', 'I2C pressure & temperature sensor (3.3V).'));
        break;
      case 'esp32_bh1750_read':
        addI2cModule('bh1750', type, 'BH1750 Lux', f('ADDR', '0x23'), L('Cảm biến cường độ ánh sáng I2C.', 'I2C ambient light sensor.'));
        break;
      case 'esp32_mpu6050_read':
        addI2cModule('mpu6050', type, 'MPU6050 6-Axis IMU', '0x68', L('Gia tốc & Con quay hồi chuyển 6 trục I2C.', '6-axis accelerometer & gyroscope I2C.'));
        break;
      case 'esp32_aht20_read':
        addI2cModule('aht20', type, 'AHT10 / AHT20', '0x38', L('Cảm biến nhiệt ẩm độ chính xác cao I2C.', 'High-accuracy I2C temp & humidity sensor.'));
        break;
      case 'esp32_sht3x_read':
        addI2cModule('sht3x', type, 'SHT30 / SHT31', f('ADDR', '0x44'), L('Cảm biến nhiệt ẩm Sensirion I2C.', 'Sensirion I2C temp & humidity sensor.'));
        break;
      case 'esp32_tcs34725_read':
        addI2cModule('tcs34725', type, 'TCS34725 RGB Color', '0x29', L('Cảm biến nhận diện màu sắc I2C.', 'I2C RGB color sensor.'));
        break;
      case 'esp32_apds9960_prox':
        addI2cModule('apds9960', type, 'APDS-9960 Proximity', '0x39', L('Cảm biến tiệm cận & cử chỉ I2C (chỉ dùng 3.3V!).', 'I2C proximity/gesture sensor (3.3V ONLY!).'));
        break;
      case 'esp32_vl53l0x_read':
        addI2cModule('vl53l0x', type, 'VL53L0X Laser ToF', '0x29', L('Đo khoảng cách bằng tia Laser I2C.', 'Time-of-Flight I2C laser distance sensor.'));
        break;
      case 'esp32_ccs811_read':
        addI2cModule('ccs811', type, 'CCS811 eCO2/TVOC', f('ADDR', '0x5A'), L('Nhớ nối chân WAKE của module CCS811 xuống GND.', 'Connect the WAKE pin on CCS811 to GND.'));
        break;
      case 'esp32_adxl345_read':
        addI2cModule('adxl345', type, 'ADXL345 Accel', '0x53', L('Cảm biến gia tốc 3 trục I2C.', '3-axis I2C accelerometer.'));
        break;
      case 'esp32_qmc5883_read':
        addI2cModule('qmc5883', type, 'QMC5883L Compass', '0x0D', L('La bàn từ trường 3 trục GY-271 I2C.', '3-axis digital compass GY-271 I2C.'));
        break;
      case 'esp32_ina219_read':
        addI2cModule('ina219', type, 'INA219 DC Power', '0x40', L('Mắc nối tiếp VIN+ và VIN- với tải cần đo dòng điện.', 'Wire VIN+ and VIN- in series with the load being measured.'));
        break;
      case 'esp32_max30102_read':
        addI2cModule('max30102', type, 'MAX30102 Heart/SpO2', '0x57', L('Cảm biến nhịp tim & oxy máu quang học I2C.', 'Optical PPG heart-rate & oximeter I2C sensor.'));
        break;

      // --- Multi-wire Specific Sensors ---
      case 'esp32_ultrasonic_read': {
        const trig = f('TRIG', defaultOut);
        const echo = f('ECHO', defaultIn);
        const key = `hcsr04_${trig}_${echo}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'HC-SR04 Ultrasonic',
            supply: '5V',
            note: L(
              'HC-SR04 dùng nguồn 5V (hoặc dùng bản HC-SR04P/RCWL-1601 chạy trực tiếp 3.3V cho ESP32).',
              'Standard HC-SR04 uses 5V (use HC-SR04P / RCWL-1601 for direct 3.3V operation on ESP32).',
            ),
            wires: [
              { modulePin: 'VCC', mcuPin: '5V', role: 'power', color: COLOR_VCC },
              { modulePin: 'TRIG', mcuPin: formatMcuPin(trig, board), role: 'signal', color: nextColor() },
              { modulePin: 'ECHO', mcuPin: formatMcuPin(echo, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_hx711_read': {
        const dt = f('DT', defaultIn);
        const sck = f('SCK', defaultOut);
        const key = `hx711_${dt}_${sck}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'HX711 Loadcell Amp',
            supply: vLogic,
            note: L('4 dây Loadcell (Đỏ E+, Đen E-, Trắng A-, Xanh A+) nối vào đầu cân của mạch HX711.', 'Connect Loadcell 4 wires (E+, E-, A-, A+) to the bridge side of HX711.'),
            wires: [
              { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'DT (DOUT)', mcuPin: formatMcuPin(dt, board), role: 'signal', color: nextColor() },
              { modulePin: 'SCK', mcuPin: formatMcuPin(sck, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_encoder_read': {
        const clk = f('CLK', defaultIn);
        const dt = f('DT', defaultIn);
        const key = `enc_${clk}_${dt}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'KY-040 Rotary Encoder',
            supply: vLogic,
            note: L('Xoay núm để tăng/giảm bước đếm qua 2 pha xung vuông góc CLK & DT.', 'Quadrature rotary encoder signals on CLK and DT.'),
            wires: [
              { modulePin: '+ (VCC)', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'CLK', mcuPin: formatMcuPin(clk, board), role: 'signal', color: nextColor() },
              { modulePin: 'DT', mcuPin: formatMcuPin(dt, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_max6675_read': {
        const sck = f('SCK', defaultOut);
        const cs = f('CS', defaultOut);
        const so = f('SO', defaultIn);
        const key = `max6675_${sck}_${cs}_${so}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'MAX6675 Thermocouple',
            supply: vLogic,
            note: L('Đấu đúng cực + và - của đầu dò nhiệt K-Type vào cọc vít trên MAX6675.', 'Observe + and - polarity on the K-type thermocouple screw terminals.'),
            wires: [
              { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'SCK', mcuPin: formatMcuPin(sck, board), role: 'signal', color: nextColor() },
              { modulePin: 'CS', mcuPin: formatMcuPin(cs, board), role: 'signal', color: nextColor() },
              { modulePin: 'SO', mcuPin: formatMcuPin(so, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_dust_pm25_read': {
        const ledPin = f('LED_PIN', defaultOut);
        const adcPin = f('ADC_PIN', defaultAdc);
        const key = `pm25_${ledPin}_${adcPin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'Sharp GP2Y1010 PM2.5',
            supply: '5V',
            note: L('Mắc tụ 220µF và điện trở 150Ω cho chân V-LED theo sơ đồ chuẩn của Sharp GP2Y1010.', 'Include the standard 150Ω resistor & 220µF capacitor on V-LED per Sharp datasheet.'),
            wires: [
              { modulePin: 'VCC', mcuPin: '5V', role: 'power', color: COLOR_VCC },
              { modulePin: 'ILED', mcuPin: formatMcuPin(ledPin, board), role: 'signal', color: nextColor() },
              { modulePin: 'VO (ADC)', mcuPin: formatMcuPin(adcPin, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_gps_read': {
        const rx = f('RX', defaultIn);
        const tx = f('TX', defaultOut);
        const key = `gps_${rx}_${tx}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'NEO-6M / M8N GPS',
            supply: vLogic,
            note: L(
              'Lưu ý đấu chéo UART: chân TX của GPS nối vào chân RX của vi điều khiển (và ngược lại). Đặt ăng-ten gần cửa sổ.',
              'Cross-wire UART: GPS TX connects to MCU RX, and GPS RX connects to MCU TX. Place antenna near open sky.',
            ),
            wires: [
              { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'TX (GPS)', mcuPin: `${formatMcuPin(rx, board)} (RX)`, role: 'signal', color: nextColor() },
              { modulePin: 'RX (GPS)', mcuPin: `${formatMcuPin(tx, board)} (TX)`, role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      // --- 3-Wire 1-Pin Digital & Analog Sensors ---
      case 'esp32_dht_read':
        add3WireSensor(`dht_${f('PIN', defaultOut)}`, type, f('SENSOR', 'DHT11'), 'DATA', f('PIN', defaultOut), vLogic, L('Nếu dùng DHT rời (4 chân), thêm trở kéo lên 4.7kΩ–10kΩ giữa DATA và VCC.', 'Bare 4-pin DHT sensors require a 4.7kΩ–10kΩ pull-up resistor between DATA and VCC.'));
        break;
      case 'esp32_ds18b20_read':
        add3WireSensor(`ds18_${f('PIN', defaultOut)}`, type, 'DS18B20 1-Wire', 'DQ (Vàng)', f('PIN', defaultOut), vLogic, L('Cần điện trở kéo lên 4.7kΩ giữa chân DQ (dây vàng) và VCC (dây đỏ).', 'Requires a 4.7kΩ pull-up resistor between DQ (yellow) and VCC (red).'));
        break;
      case 'esp32_soil_moisture_read':
        add3WireSensor(`soil_${f('PIN', defaultAdc)}`, type, L('Cảm biến Độ ẩm đất', 'Soil Moisture Sensor'), 'AO', f('PIN', defaultAdc), vLogic, L('Nối chân AO (Analog Output) vào chân ADC.', 'Connect AO (Analog Out) to the ADC pin.'));
        break;
      case 'esp32_water_level_read':
        add3WireSensor(`water_${f('PIN', defaultAdc)}`, type, L('Cảm biến Mực nước / Mưa', 'Water / Rain Sensor'), 'AO / S', f('PIN', defaultAdc), vLogic, L('Tránh để nước dính vào phần linh kiện điện tử phía trên bảng mạch.', 'Keep the top electronic header dry above water.'));
        break;
      case 'esp32_ldr_read':
        add3WireSensor(`ldr_${f('PIN', defaultAdc)}`, type, L('Quang trở LDR', 'LDR Light Sensor'), 'AO', f('PIN', defaultAdc), vLogic, L('Nối chân AO để đọc mức sáng liên tục 0–100%.', 'Use the AO pin for continuous 0–100% brightness readings.'));
        break;
      case 'esp32_pir_motion':
        add3WireSensor(`pir_${f('PIN', defaultIn)}`, type, 'PIR Motion (HC-SR501)', 'OUT', f('PIN', defaultIn), '5V', L('HC-SR501 cấp nguồn 5V, ngõ ra logic OUT vẫn là mức 3.3V an toàn cho ESP32.', 'HC-SR501 takes 5V VCC while outputting safe 3.3V logic on OUT.'));
        break;
      case 'esp32_ir_obstacle':
        add3WireSensor(`ir_${f('PIN', defaultIn)}`, type, L('Hồng ngoại IR / Dò line', 'IR Obstacle / Line'), 'OUT (DO)', f('PIN', defaultIn), vLogic, L('Chỉnh biến trở trên module để đặt ngưỡng khoảng cách phát hiện.', 'Adjust the onboard potentiometer to calibrate detection threshold.'));
        break;
      case 'esp32_touch_sensor':
        add3WireSensor(`touch_${f('PIN', defaultIn)}`, type, 'TTP223 Touch Pad', 'I/O (SIG)', f('PIN', defaultIn), vLogic, L('Chạm nhẹ ngón tay vào mặt cảm ứng để xuất mức CAO.', 'Touch the capacitive pad to output HIGH.'));
        break;
      case 'esp32_vibration_sensor':
        add3WireSensor(`vib_${f('PIN', defaultIn)}`, type, 'SW-420 Vibration / Tilt', 'DO', f('PIN', defaultIn), vLogic, L('Nối chân DO (Digital Out) của module rung SW-420.', 'Connect the DO (Digital Out) pin of SW-420.'));
        break;
      case 'esp32_gas_sensor_read':
        add3WireSensor(`gas_${f('PIN', defaultAdc)}`, type, `${f('MODEL', 'MQ-2')} Gas Sensor`, 'AO', f('PIN', defaultAdc), '5V', L('Đầu đốt cảm biến MQ dùng nguồn 5V; trên mạch 3.3V nên dùng cầu phân áp cho chân AO nếu nồng độ kịch trần.', 'MQ heater uses 5V; use a voltage divider on AO for 3.3V MCUs if output exceeds 3.3V.'));
        break;
      case 'esp32_flame_detected':
        add3WireSensor(`flame_${f('PIN', defaultIn)}`, type, 'KY-026 Flame Sensor', 'DO', f('PIN', defaultIn), vLogic, L('Ngõ ra DO xuống mức THẤP (0) khi phát hiện tia hồng ngoại của lửa.', 'DO pulls LOW when flame IR radiation is detected.'));
        break;
      case 'esp32_sound_read':
        add3WireSensor(`sound_${f('PIN', defaultAdc)}`, type, 'Mic / Sound Sensor', 'AO / OUT', f('PIN', defaultAdc), vLogic, L('Nối ngõ ra Analog của module micro vào chân ADC.', 'Connect microphone analog output to ADC pin.'));
        break;
      case 'esp32_magnetic_detected':
        add3WireSensor(`mag_${f('PIN', defaultIn)}`, type, 'Hall / Reed Magnetic', 'DO / S', f('PIN', defaultIn), vLogic, L('Nếu dùng công tắc từ cửa 2 dây (Reed Switch), nối 1 dây vào chân GPIO và 1 dây vào GND.', 'For a 2-wire magnetic door reed switch, connect between GPIO and GND.'));
        break;
      case 'esp32_lm35_read':
        add3WireSensor(`lm35_${f('PIN', defaultAdc)}`, type, f('MODEL', 'LM35'), 'VOUT', f('PIN', defaultAdc), vLogic, L('Nhìn mặt phẳng chữ của LM35/TMP36: chân trái VCC, chân giữa VOUT, chân phải GND.', 'Facing flat label side: Left = VCC, Middle = VOUT, Right = GND.'));
        break;
      case 'esp32_ntc_read':
        add3WireSensor(`ntc_${f('PIN', defaultAdc)}`, type, 'NTC 10K Thermistor', 'AO', f('PIN', defaultAdc), vLogic, L('Module NTC 10K có sẵn trở phân áp 10K trên mạch.', '10K NTC module with onboard 10K divider resistor.'));
        break;
      case 'esp32_tds_read':
        add3WireSensor(`tds_${f('PIN', defaultAdc)}`, type, 'TDS Water Meter', 'A (Analog)', f('PIN', defaultAdc), vLogic, L('Module TDS tương thích nguồn 3.3V–5V, ngõ ra tối đa 2.3V an toàn cho mọi chip.', 'TDS board works on 3.3V–5V with max 2.3V analog output.'));
        break;
      case 'esp32_ph_read':
        add3WireSensor(`ph_${f('PIN', defaultAdc)}`, type, 'pH Sensor (PH-4502C)', 'PO', f('PIN', defaultAdc), '5V', L('Nối chân PO (pH Output) vào chân ADC; hiệu chuẩn điểm pH 7.0 ở 2.5V.', 'Connect PO (pH Out) to ADC; neutral pH 7.0 is calibrated around 2.5V.'));
        break;
      case 'esp32_turbidity_read':
        add3WireSensor(`turb_${f('PIN', defaultAdc)}`, type, 'Water Turbidity', 'AO', f('PIN', defaultAdc), '5V', L('Đặt cảm biến ở chế độ Analog (gạt công tắc sang A nếu có).', 'Set module switch to A (Analog) mode if present.'));
        break;
      case 'esp32_water_flow_read':
        add3WireSensor(`flow_${f('PIN', defaultIn)}`, type, 'YF-S201 Water Flow', 'PULSE (Vàng)', f('PIN', defaultIn), '5V', L('Dây Đỏ 5V, Đen GND, Vàng xuất xung Hall theo tốc độ nước chảy.', 'Red = 5V, Black = GND, Yellow = Hall pulse output.'));
        break;
      case 'esp32_uv_read':
        add3WireSensor(`uv_${f('PIN', defaultAdc)}`, type, 'GUVA-S12SD UV Sensor', 'SIG', f('PIN', defaultAdc), vLogic, L('Hướng mặt cảm biến trực tiếp ra ánh nắng để đo chỉ số UV.', 'Point sensor window toward sunlight to measure UV index.'));
        break;
      case 'esp32_sharp_ir_read':
        add3WireSensor(`sharp_${f('PIN', defaultAdc)}`, type, 'Sharp GP2Y0A21 IR', 'VO', f('PIN', defaultAdc), '5V', L('Cấp nguồn 5V; điện áp trả về tối đa ~3.1V an toàn cho chân ADC.', 'Power with 5V; max output voltage is ~3.1V.'));
        break;
      case 'esp32_radar_motion':
        add3WireSensor(`radar_${f('PIN', defaultIn)}`, type, 'RCWL-0516 Radar', 'OUT', f('PIN', defaultIn), '5V', L('Chân VIN cấp 4–28V (dùng 5V); chân OUT xuất mức logic 3.3V khi có chuyển động.', 'Supply 5V to VIN; OUT pin outputs 3.3V logic on motion.'));
        break;
      case 'esp32_fsr_read':
        add3WireSensor(`fsr_${f('PIN', defaultAdc)}`, type, 'FSR402 Force Sensor', 'AO', f('PIN', defaultAdc), vLogic, L('Nếu dùng lá FSR rời 2 chân, mắc cầu phân áp với điện trở 10kΩ xuống GND.', 'For a bare 2-pin FSR pad, use a 10kΩ pull-down resistor to GND.'));
        break;
      case 'esp32_acs712_read':
        add3WireSensor(`acs_${f('PIN', defaultAdc)}`, type, `ACS712 Current (${f('SENS', '185')}mV/A)`, 'OUT', f('PIN', defaultAdc), '5V', L('Mắc tải cần đo nối tiếp qua 2 cọc vít lớn của ACS712.', 'Connect the load in series through the two screw terminals on ACS712.'));
        break;
      case 'esp32_voltage_read':
        add3WireSensor(`volt_${f('PIN', defaultAdc)}`, type, 'DC Voltage 0-25V', 'S (Signal)', f('PIN', defaultAdc), 'Passive', L('Chân - nối chung GND, chân S nối ADC; nguồn DC cần đo cấp vào cọc vít VCC & GND.', 'Connect - to MCU GND and S to ADC; apply measured DC voltage to screw terminals.'));
        break;
      case 'esp32_ir_recv_active':
        add3WireSensor(`irrecv_${f('PIN', defaultIn)}`, type, 'VS1838B IR Receiver', 'OUT / S', f('PIN', defaultIn), vLogic, L('Hướng điều khiển hồng ngoại về phía mắt thu đen 38kHz.', 'Point any 38kHz IR remote toward the receiver dome.'));
        break;
      default:
        break;
    }
  }

  return Array.from(map.values());
}
