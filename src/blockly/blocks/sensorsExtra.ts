import * as Blockly from 'blockly';
import { getActiveBoard } from '../../boards';
import { getActiveLanguage, getTranslations } from '../../i18n';

function L(vi: string, en: string): string {
  return getActiveLanguage() === 'en' ? en : vi;
}

function formatPinLabel(label: string): string {
  const t = getTranslations().blocks;
  return label.replace('Chỉ đọc', t.inputOnlyPinSuffix);
}

function toDropdownOptions(pins: { label: string; value: string }[]): [string, string][] {
  return pins.map((p) => [formatPinLabel(p.label), p.value]);
}

function digitalOutPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().digitalOutputPins));
}

function digitalInPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().digitalInputPins));
}

function adcPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().adcPins));
}

export function registerExtraMarketSensorBlocks(): void {
  // =========================================================
  // 1. Temperature & Weather (AHT20, SHT31, LM35/TMP36, NTC, MAX6675)
  // =========================================================
  Blockly.Blocks['esp32_aht20_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc AHT10/AHT20', 'Read AHT10/AHT20'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Nhiệt độ (°C)', 'Temperature (°C)'), 'TEMP'],
            [L('Độ ẩm (%)', 'Humidity (%)'), 'HUM'],
          ]),
          'METRIC',
        )
        .appendField('(I2C 0x38)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc nhiệt độ hoặc độ ẩm độ chính xác cao từ cảm biến AHT10 / AHT20 / AHT21 qua I2C.',
          'Read high-accuracy temperature or humidity from an AHT10 / AHT20 / AHT21 I2C sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_sht3x_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc SHT30/SHT31', 'Read SHT30/SHT31'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Nhiệt độ (°C)', 'Temperature (°C)'), 'TEMP'],
            [L('Độ ẩm (%)', 'Humidity (%)'), 'HUM'],
          ]),
          'METRIC',
        )
        .appendField('I2C')
        .appendField(
          new Blockly.FieldDropdown([
            ['0x44', '0x44'],
            ['0x45', '0x45'],
          ]),
          'ADDR',
        );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc nhiệt độ hoặc độ ẩm từ cảm biến công nghiệp Sensirion SHT30 / SHT31 qua I2C.',
          'Read temperature or humidity from a Sensirion SHT30 / SHT31 I2C sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lm35_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhiệt độ', 'Temperature'))
        .appendField(
          new Blockly.FieldDropdown([
            ['LM35 (°C)', 'LM35'],
            ['TMP36 (°C)', 'TMP36'],
          ]),
          'MODEL',
        )
        .appendField(L('chân ADC', 'ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc nhiệt độ (°C) từ cảm biến tương tự LM35 hoặc TMP36.',
          'Read temperature (°C) from an analog LM35 or TMP36 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ntc_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhiệt độ NTC-MF52AT 10K (°C) chân ADC', 'NTC-MF52AT Thermistor (°C) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Tính nhiệt độ (°C) từ cảm biến nhiệt điện trở NTC-MF52AT 10K (Beta 3950).',
          'Calculate temperature (°C) from an NTC-MF52AT 10K thermistor module (Beta 3950).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_max6675_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhiệt độ K-Type MAX6675 (°C) SCK', 'MAX6675 Thermocouple (°C) SCK'))
        .appendField(digitalOutPinField(), 'SCK')
        .appendField('CS')
        .appendField(digitalOutPinField(), 'CS')
        .appendField('SO')
        .appendField(digitalInPinField(), 'SO');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nhiệt độ cao (0 - 1024°C) bằng cặp nhiệt điện K-Type và module MAX6675.',
          'Measure high temperatures (0 - 1024°C) with a K-type thermocouple & MAX6675.',
        ),
      );
    },
  };

  // =========================================================
  // 2. Soil, Water & Hydroponics (TDS, pH, Turbidity, Water Flow)
  // =========================================================
  Blockly.Blocks['esp32_tds_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nước TDS / EC đọc', 'Water TDS / EC'))
        .appendField(
          new Blockly.FieldDropdown([
            ['TDS (ppm)', 'TDS'],
            ['EC (µS/cm)', 'EC'],
          ]),
          'UNIT',
        )
        .appendField(L('chân ADC', 'ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo tổng chất rắn hòa tan TDS (ppm) hoặc độ dẫn điện EC (µS/cm) của dung dịch thủy canh.',
          'Measure Total Dissolved Solids TDS (ppm) or Electrical Conductivity EC (µS/cm) of hydroponic water.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ph_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Độ pH nước (0-14) chân ADC', 'Water pH (0-14) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc độ pH dung dịch (0.0 - 14.0) từ module điện cực PH-4502C.',
          'Read liquid pH value (0.0 - 14.0) from an analog pH sensor module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_turbidity_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Độ đục của nước (%) chân ADC', 'Water Turbidity (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo mức độ đục của nước (0% = nước trong, 100% = rất đục).',
          'Measure water cloudiness/turbidity (0% = clear, 100% = opaque).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_water_flow_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Lưu lượng nước YF-S201 (L/phút) chân', 'Water Flow YF-S201 (L/min) pin'))
        .appendField(digitalInPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đếm xung trong 250ms để tính lưu lượng dòng chảy (Lít/phút) từ cảm biến YF-S201.',
          'Measure water flow rate in Liters/min by sampling pulses from a YF-S201 Hall flow sensor.',
        ),
      );
    },
  };

  // =========================================================
  // 3. Light, Color & UV (UV GUVA-S12SD, TCS34725 RGB, APDS9960 Proximity)
  // =========================================================
  Blockly.Blocks['esp32_uv_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(
          L(
            'Tia cực tím UV (ML8511 / GUVA-S12SD) chân ADC',
            'UV Sensor (ML8511 / GUVA-S12SD) ADC pin',
          ),
        )
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo cường độ / chỉ số tia cực tím UV Index (0 - 15) bằng cảm biến ML8511 hoặc GUVA-S12SD.',
          'Measure UV Index (0 - 15) from an ML8511 or GUVA-S12SD analog UV sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_tcs34725_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến màu TCS34725 kênh', 'TCS34725 Color channel'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Đỏ (Red)', 'Red (R)'), 'R'],
            [L('Xanh lá (Green)', 'Green (G)'), 'G'],
            [L('Xanh dương (Blue)', 'Blue (B)'), 'B'],
            [L('Độ sáng tổng (Clear)', 'Clear (C)'), 'C'],
          ]),
          'CHANNEL',
        )
        .appendField('(I2C 0x29)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc giá trị màu Đỏ / Xanh lá / Xanh dương (0-255) từ cảm biến màu TCS34725 qua I2C.',
          'Read normalized RGB color channels (0-255) or Clear light from a TCS34725 I2C color sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_apds9960_prox'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        L('Tiệm cận quang học APDS-9960 (0-255) I2C', 'APDS-9960 Optical Proximity (0-255) I2C'),
      );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc mức độ tiệm cận gần/xa (0-255) từ cảm biến cử chỉ & tiệm cận APDS-9960 (I2C 0x39).',
          'Read proximity value (0-255) from an APDS-9960 I2C gesture/proximity sensor (0x39).',
        ),
      );
    },
  };

  // =========================================================
  // 4. Distance & Laser ToF (VL53L0X, Sharp GP2Y0A21)
  // =========================================================
  Blockly.Blocks['esp32_vl53l0x_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        L('Khoảng cách Laser VL53L0X (mm) I2C', 'VL53L0X Laser Distance (mm) I2C'),
      );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo khoảng cách chính xác tới từng mili-mét bằng tia Laser ToF VL53L0X (I2C 0x29).',
          'Measure millimeter distance using a VL53L0X Time-of-Flight Laser sensor (I2C 0x29).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_sharp_ir_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Khoảng cách hồng ngoại Sharp (cm) chân ADC', 'Sharp IR Distance (cm) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo khoảng cách (10 - 80 cm) từ cảm biến hồng ngoại tương tự Sharp GP2Y0A21YK0F.',
          'Measure distance (10 - 80 cm) using an analog Sharp GP2Y0A21YK0F IR distance sensor.',
        ),
      );
    },
  };

  // =========================================================
  // 5. Motion, Force & Mechanics (Radar RCWL-0516, HX711 Loadcell, FSR, Encoder)
  // =========================================================
  Blockly.Blocks['esp32_radar_motion'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Radar vi sóng RCWL-0516/LD2410 chân', 'Microwave Radar RCWL-0516 pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('có chuyển động?', 'motion detected?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Phát hiện chuyển động người bằng sóng vi sóng Doppler (RCWL-0516 / HLK-LD2410 OUT).',
          'Detect human presence/movement using a Doppler microwave radar module (RCWL-0516 / LD2410).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_hx711_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cân lực Loadcell HX711 chân DT', 'HX711 Loadcell raw weight DT'))
        .appendField(digitalInPinField(), 'DT')
        .appendField('SCK')
        .appendField(digitalOutPinField(), 'SCK');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc giá trị 24-bit từ mạch khuếch đại cân điện tử Loadcell HX711.',
          'Read signed 24-bit force/weight value from an HX711 Loadcell amplifier.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_fsr_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(
          L(
            'Áp suất màng mỏng (Thin-film Pressure %) chân ADC',
            'Thin-film Pressure Sensor (%) ADC pin',
          ),
        )
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo lực ép / áp suất màng mỏng (0 - 100%) trên cảm biến Thin-film Pressure / FSR402.',
          'Measure applied force/pressure (0 - 100%) on a Thin-film Pressure / FSR402 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_encoder_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Núm xoay Encoder KY-040 bước xoay CLK', 'Rotary Encoder KY-040 step CLK'))
        .appendField(digitalInPinField(), 'CLK')
        .appendField('DT')
        .appendField(digitalInPinField(), 'DT');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Trả về chiều xoay hiện tại (-1, 0, hoặc +1) của núm vặn Rotary Encoder KY-040.',
          'Read rotation step (-1, 0, or +1) from a KY-040 mechanical rotary encoder.',
        ),
      );
    },
  };

  // =========================================================
  // 6. Air Quality & Dust (CCS811 eCO2/TVOC, Sharp PM2.5 Dust)
  // =========================================================
  Blockly.Blocks['esp32_ccs811_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Không khí CCS811 đọc', 'CCS811 Air Quality'))
        .appendField(
          new Blockly.FieldDropdown([
            ['eCO2 (ppm)', 'CO2'],
            ['TVOC (ppb)', 'TVOC'],
          ]),
          'METRIC',
        )
        .appendField('I2C')
        .appendField(
          new Blockly.FieldDropdown([
            ['0x5A', '0x5A'],
            ['0x5B', '0x5B'],
          ]),
          'ADDR',
        );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nồng độ khí CO2 tương đương (ppm) và hợp chất hữu cơ bay hơi TVOC (ppb) qua cảm biến CCS811.',
          'Measure equivalent CO2 (ppm) and Total VOC (ppb) from a CCS811 I2C air quality sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_dust_pm25_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Bụi mịn Sharp PM2.5 (µg/m³) LED', 'Sharp PM2.5 Dust (µg/m³) LED'))
        .appendField(digitalOutPinField(), 'LED_PIN')
        .appendField('ADC')
        .appendField(adcPinField(), 'ADC_PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo mật độ bụi mịn quang học (µg/m³) bằng cảm biến bụi Sharp GP2Y1010AU0F.',
          'Measure fine dust density (µg/m³) using a Sharp GP2Y1010AU0F optical dust sensor.',
        ),
      );
    },
  };

  // =========================================================
  // 7. IMU, Compass & GPS (ADXL345, QMC5883L Compass, NEO-6M GPS)
  // =========================================================
  Blockly.Blocks['esp32_adxl345_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Gia tốc DXL345 / ADXL345 trục', 'DXL345 / ADXL345 Accel axis'))
        .appendField(
          new Blockly.FieldDropdown([
            ['X (g)', 'X'],
            ['Y (g)', 'Y'],
            ['Z (g)', 'Z'],
          ]),
          'AXIS',
        )
        .appendField('(I2C 0x53)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc gia tốc 3 trục X / Y / Z (đo độ nghiêng & rung động, đơn vị g) từ module DXL345 / ADXL345 qua I2C.',
          'Read 3-axis acceleration X / Y / Z (tilt & vibration in g) from a DXL345 / ADXL345 I2C module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_qmc5883_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('La bàn số QMC5883L đọc', 'QMC5883L Compass'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Góc phương vị (0-360°)', 'Heading (0-360°)'), 'HEADING'],
            [L('Từ trường X', 'Mag X'), 'X'],
            [L('Từ trường Y', 'Mag Y'), 'Y'],
            [L('Từ trường Z', 'Mag Z'), 'Z'],
          ]),
          'METRIC',
        )
        .appendField('(I2C 0x0D)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc góc hướng Bắc la bàn (0-360°) hoặc từ trường 3 trục từ cảm biến QMC5883L (GY-271).',
          'Read compass heading (0-360°) or 3-axis magnetic field from a QMC5883L (GY-271) I2C magnetometer.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_gps_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Định vị GPS (NEO-6M / NEO-7M) đọc', 'GPS (NEO-6M / NEO-7M) read'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Vĩ độ (Latitude)', 'Latitude'), 'LAT'],
            [L('Kinh độ (Longitude)', 'Longitude'), 'LON'],
            [L('Tốc độ (km/h)', 'Speed (km/h)'), 'SPEED'],
          ]),
          'METRIC',
        )
        .appendField('RX')
        .appendField(digitalInPinField(), 'RX')
        .appendField('TX')
        .appendField(digitalOutPinField(), 'TX');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc tọa độ vệ tinh Vĩ độ, Kinh độ hoặc Tốc độ từ module GPS NEO-6M / NEO-7M / NEO-M8N (UART 9600).',
          'Read Latitude, Longitude, or Speed (km/h) from a NEO-6M / NEO-7M / NEO-M8N UART GPS module.',
        ),
      );
    },
  };

  // =========================================================
  // 8. Power, Biometrics & IR Remote (INA219, ACS712, Voltage, MAX30102, IR Recv)
  // =========================================================
  Blockly.Blocks['esp32_ina219_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đo điện INA219', 'INA219 Power'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Điện áp Bus (V)', 'Bus Voltage (V)'), 'VOLT'],
            [L('Dòng điện (mA)', 'Current (mA)'), 'CURR'],
            [L('Công suất (mW)', 'Power (mW)'), 'POW'],
          ]),
          'METRIC',
        )
        .appendField('(I2C 0x40)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo điện áp DC (0-26V), dòng điện (mA) và công suất tiêu thụ (mW) qua cảm biến INA219 (I2C 0x40).',
          'Measure DC voltage (V), current (mA), and power (mW) using an INA219 I2C power monitor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_acs712_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Dòng điện ACS712 (A) loại', 'ACS712 Current (A) range'))
        .appendField(
          new Blockly.FieldDropdown([
            ['5A (185mV/A)', '185'],
            ['20A (100mV/A)', '100'],
            ['30A (66mV/A)', '66'],
          ]),
          'SENS',
        )
        .appendField('ADC')
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo cường độ dòng điện một chiều (Ampe) qua module cảm biến dòng Hall ACS712.',
          'Measure DC current in Amperes using an ACS712 Hall-effect current sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_voltage_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đo điện áp DC 0-25V (V) chân ADC', 'DC Voltage 0-25V (V) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo điện áp pin / nguồn ngoài bằng module cầu phân áp tỷ lệ 5:1 (0 - 16.5V trên 3.3V, 0 - 25V trên 5V).',
          'Measure external battery/supply DC voltage using a standard 5:1 voltage divider module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_max30102_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhịp tim / SpO2 MAX30102 kênh', 'MAX30102 Heart/SpO2 channel'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Hồng ngoại (IR - Nhịp mạch)', 'Infrared (IR Pulse)'), 'IR'],
            [L('Ánh sáng Đỏ (Red)', 'Red LED'), 'RED'],
          ]),
          'CH',
        )
        .appendField('(I2C 0x57)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc tín hiệu xung quang học IR/Red 18-bit từ cảm biến nhịp tim & oxy máu MAX30102 (I2C 0x57).',
          'Read 18-bit optical PPG pulse signal (IR / Red) from a MAX30102 heart-rate & oximeter sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ir_recv_active'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Mắt thu Remote IR (VS1838B) chân', 'IR Remote Receiver (VS1838B) pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('có tín hiệu bấm?', 'signal received?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Trả về Đúng khi mắt thu hồng ngoại 38kHz (VS1838B / KY-022) nhận được sóng từ điều khiển từ xa.',
          'Returns true when a 38kHz IR receiver module (VS1838B / KY-022) detects a remote button press.',
        ),
      );
    },
  };
}
