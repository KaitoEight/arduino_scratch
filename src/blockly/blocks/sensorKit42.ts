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

function pwmPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().pwmPins));
}

function adcPinField(): Blockly.FieldDropdown {
  return new Blockly.FieldDropdown(() => toDropdownOptions(getActiveBoard().adcPins));
}

/**
 * Registers dedicated blocks for the complete 42-in-1 STEM Sensor & Actuator Kit
 * organized across 6 hardware categories:
 * 1. Environment & Gas
 * 2. Motion, Distance & Force
 * 3. Magnetic, Sound & Identification
 * 4. Communication & Input
 * 5. Display, Light & Audio (Output)
 * 6. Actuators & Switching
 */
export function registerSensorKit42Blocks(): void {
  // =========================================================================
  // 1. Environment & Gas (MQ-2, MQ-3, Steam, Analog Flame)
  // (DHT11/XHT11, DS18B20, NTC-MF52AT, Digital Flame, Photoresistor registered in core/sensors)
  // =========================================================================
  Blockly.Blocks['esp32_mq2_gas_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Khói & Khí Gas MQ-2 (%) chân ADC', 'MQ-2 Smoke & Gas (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nồng độ khói và khí gas dễ cháy LPG/Propane (0 - 100%) bằng cảm biến Analog MQ-2.',
          'Measure smoke and combustible gas concentration (0 - 100%) using an analog MQ-2 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_mq3_alcohol_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nồng độ Cồn MQ-3 (%) chân ADC', 'MQ-3 Alcohol Sensor (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nồng độ hơi cồn Ethanol trong hơi thở hoặc môi trường (0 - 100%) bằng cảm biến MQ-3.',
          'Measure alcohol vapor concentration in breath or air (0 - 100%) using an MQ-3 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_steam_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Hơi nước / Giọt mưa (Steam %) chân ADC', 'Steam / Moisture Sensor (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo mức độ ngưng tụ hơi nước hoặc giọt nước mưa trên bề mặt cảm biến (0 - 100%).',
          'Detect steam condensation or rain droplets on the analog trace pad (0 - 100%).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_flame_analog_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cường độ Lửa hồng ngoại (Flame %) chân ADC', 'Flame IR Intensity (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc cường độ tia hồng ngoại từ ngọn lửa dạng Analog (0 - 100%).',
          'Read analog infrared flame intensity (0 - 100%) from a Flame Sensor.',
        ),
      );
    },
  };

  // =========================================================================
  // 2. Motion, Distance & Force
  // (PIR, SR01 Ultrasonic, DXL345/ADXL345, Thin-film Pressure registered + Obstacle, Line, Photo Interrupter, Tilt, Collision)
  // =========================================================================
  Blockly.Blocks['esp32_obstacle_avoidance'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Vật cản hồng ngoại chân', 'Obstacle Avoidance IR pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('có vật cản phía trước?', 'obstacle ahead?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Phát hiện chướng ngại vật phía trước bằng tia hồng ngoại phản xạ (kích mức THẤP khi gặp vật cản).',
          'Detect obstacles in front using reflected IR light (active-LOW output when obstacle detected).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_line_tracking'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Dò đường (Line Tracking) chân', 'Line Tracking Sensor pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('đang trên Vạch Đen?', 'on Black Line?'), 'BLACK'],
            [L('đang trên Nền Trắng?', 'on White Surface?'), 'WHITE'],
          ]),
          'TARGET',
        );
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Cảm biến dò line hồng ngoại TCRT5000 cho xe robot nhận diện vạch đen hoặc nền trắng.',
          'TCRT5000 IR line tracking sensor for line-follower robots (detects black line vs white surface).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_photo_interrupter'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Quang chữ U (Photo Interrupter) chân', 'Photo Interrupter (U-Slot) pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('có vật chắn khe?', 'beam blocked?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Phát hiện vật đi qua khe chữ U hoặc đếm đĩa xung tốc độ động cơ.',
          'Detect an object blocking the optical U-slot beam (speed encoder / limit detector).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_tilt_sensor'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Nghiêng (Tilt Sensor) chân', 'Tilt Sensor Switch pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('đang bị nghiêng?', 'is tilted?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Phát hiện góc nghiêng hoặc lật bằng công tắc bi kim loại (SW-520D / Tilt Module).',
          'Detect tilt orientation change via a ball-bearing tilt switch module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_collision_sensor'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Va chạm (Collision Switch) chân', 'Collision Limit Switch pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('bị va chạm?', 'hit / pressed?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Công tắc hành trình phát hiện va chạm cơ học cho robot hoặc cơ cấu giới hạn hành trình.',
          'Mechanical microswitch / bumper collision sensor (active-LOW when pressed).',
        ),
      );
    },
  };

  // =========================================================================
  // 3. Magnetic, Sound & Identification
  // (Hall, Reed Switch, Sound, RFID 13.56MHz, IR Receiver Code, DS1307 Clock)
  // =========================================================================
  Blockly.Blocks['esp32_hall_sensor'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Từ trường Hall chân', 'Hall Magnetic Sensor pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('phát hiện từ trường?', 'magnet detected?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Cảm biến hiệu ứng Hall (A3144 / KY-003) phát hiện cực từ nam châm lại gần.',
          'Hall-effect magnetic sensor (A3144 / KY-003) detects nearby magnetic field.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_reed_switch'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Công tắc từ (Reed Switch) chân', 'Reed Switch Sensor pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('đóng mạch (có nam châm)?', 'closed (magnet near)?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Ống công tắc từ thủy tinh đóng tiếp điểm khi có nam châm lại gần (cảm biến mở cửa, đếm vòng).',
          'Glass magnetic reed switch closes circuit when a magnet is nearby.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_rfid_card_present'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Module RFID 13.56MHz chuẩn', 'RFID 13.56MHz'))
        .appendField(
          new Blockly.FieldDropdown([
            ['I2C (0x28)', 'I2C'],
            ['SPI (RC522)', 'SPI'],
          ]),
          'BUS',
        )
        .appendField('CS')
        .appendField(digitalOutPinField(), 'CS')
        .appendField(L('có thẻ từ quẹt?', 'card present?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Kiểm tra xem có thẻ từ RFID / NFC 13.56MHz (MIFARE) đang đặt gần ăng-ten MFRC522 / WS1850S hay không.',
          'Check whether a 13.56MHz RFID/NFC card or tag is present near the MFRC522 / WS1850S reader.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_rfid_read_uid'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc mã UID thẻ RFID 13.56MHz', 'Read RFID 13.56MHz Card UID'))
        .appendField(
          new Blockly.FieldDropdown([
            ['I2C (0x28)', 'I2C'],
            ['SPI (RC522)', 'SPI'],
          ]),
          'BUS',
        )
        .appendField('CS')
        .appendField(digitalOutPinField(), 'CS');
      this.setOutput(true, 'String');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc chuỗi mã định danh HEX (ví dụ "A1B2C3D4") của thẻ từ RFID 13.56MHz; trả về chuỗi rỗng "" nếu chưa có thẻ.',
          'Read the uppercase hexadecimal UID string (e.g. "A1B2C3D4") of a 13.56MHz RFID card, or "" if none.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ir_recv_code'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc mã phím Remote IR (NEC) chân', 'Read IR Receiver NEC Code pin'))
        .appendField(digitalInPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Giải mã lệnh phím bấm (0 - 255) từ điều khiển hồng ngoại chuẩn NEC 38kHz; trả về -1 nếu không có phím bấm.',
          'Decode NEC 38kHz IR remote command byte (0 - 255), or return -1 when idle.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ds1307_set'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        L('Cài giờ Đồng hồ DS1307 RTC (I2C 0x68)', 'Set DS1307 RTC Clock (I2C 0x68)'),
      );
      this.appendValueInput('YEAR').setCheck('Number').appendField(L('Năm', 'Y'));
      this.appendValueInput('MONTH').setCheck('Number').appendField(L('Tháng', 'M'));
      this.appendValueInput('DAY').setCheck('Number').appendField(L('Ngày', 'D'));
      this.appendValueInput('HOUR').setCheck('Number').appendField(L('Giờ', 'H'));
      this.appendValueInput('MIN').setCheck('Number').appendField(L('Phút', 'Min'));
      this.appendValueInput('SEC').setCheck('Number').appendField(L('Giây', 'Sec'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Cập nhật ngày giờ thực (Năm, Tháng, Ngày, Giờ, Phút, Giây) vào chip đồng hồ DS1307 / DS3231 qua I2C (0x68).',
          'Set real-time date and time into a DS1307 / DS3231 I2C RTC module (0x68).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ds1307_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc Đồng hồ DS1307 RTC', 'Read DS1307 RTC'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Giờ (0-23)', 'Hour (0-23)'), 'HOUR'],
            [L('Phút (0-59)', 'Minute (0-59)'), 'MIN'],
            [L('Giây (0-59)', 'Second (0-59)'), 'SEC'],
            [L('Ngày (1-31)', 'Day (1-31)'), 'DAY'],
            [L('Tháng (1-12)', 'Month (1-12)'), 'MONTH'],
            [L('Năm (20xx)', 'Year (20xx)'), 'YEAR'],
          ]),
          'FIELD',
        )
        .appendField('(I2C 0x68)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc thời gian thực hiện tại từ module đồng hồ DS1307 (I2C 0x68).',
          'Read current real-time clock field from a DS1307 RTC module (I2C 0x68).',
        ),
      );
    },
  };

  // =========================================================================
  // 4. Communication & Input Modules
  // (Button, 5-Channel AD Button, Capacitive Touch, Potentiometer, Rotary Encoder + SW, Joystick + SW)
  // =========================================================================
  Blockly.Blocks['esp32_ad_button_5ch'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Module 5 Nút nhấn Analog (AD Button) chân ADC', '5-Channel AD Button ADC pin'))
        .appendField(adcPinField(), 'PIN')
        .appendField(L('mã phím (0-5)', 'key (0-5)'));
      this.setOutput(true, 'Number');
      this.setStyle('input_blocks');
      this.setTooltip(
        L(
          'Đọc 5 nút nhấn qua 1 chân Analog duy nhất: trả về 1..5 tương ứng SW1..SW5, hoặc 0 nếu không nhấn.',
          'Read a 5-button analog resistor-ladder keypad on 1 ADC pin: returns 1..5 for SW1..SW5, or 0 when idle.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ad_button_is_pressed'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('5 Nút nhấn Analog chân ADC', '5-CH AD Button ADC pin'))
        .appendField(adcPinField(), 'PIN')
        .appendField(L('phím', 'key'))
        .appendField(
          new Blockly.FieldDropdown([
            ['SW1 (K1)', '1'],
            ['SW2 (K2)', '2'],
            ['SW3 (K3)', '3'],
            ['SW4 (K4)', '4'],
            ['SW5 (K5)', '5'],
          ]),
          'KEY',
        )
        .appendField(L('đang nhấn?', 'pressed?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('input_blocks');
      this.setTooltip(
        L(
          'Kiểm tra xem một phím cụ thể (SW1..SW5) trên module 5-Channel AD Button có đang được nhấn hay không.',
          'Check whether a specific key (SW1..SW5) on the 5-Channel AD Button module is pressed.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_potentiometer_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Biến trở xoay (Potentiometer) chân ADC', 'Rotary Potentiometer ADC pin'))
        .appendField(adcPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Phần trăm (0-100%)', 'Percent (0-100%)'), 'PERCENT'],
            [L('Giá trị thô (ADC)', 'Raw ADC'), 'RAW'],
          ]),
          'MODE',
        );
      this.setOutput(true, 'Number');
      this.setStyle('input_blocks');
      this.setTooltip(
        L(
          'Đọc góc vặn của module biến trở xoay (Rotary Potentiometer) theo phần trăm 0-100% hoặc giá trị ADC thô.',
          'Read knob position of a Rotary Potentiometer module as 0-100% or raw ADC counts.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_encoder_sw_pressed'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nút nhấn trên Rotary Encoder chân SW', 'Rotary Encoder Switch SW pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('đang bấm?', 'pressed?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('input_blocks');
      this.setTooltip(
        L(
          'Kiểm tra nút nhấn tích hợp trên trục núm vặn Rotary Encoder (chân SW, kích mức THẤP).',
          'Check if the push-button shaft on a Rotary Encoder module (SW pin, active-LOW) is pressed.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_joystick_axis_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cần điều khiển Joystick trục', 'Joystick Module axis'))
        .appendField(
          new Blockly.FieldDropdown([
            ['X (VRx)', 'X'],
            ['Y (VRy)', 'Y'],
          ]),
          'AXIS',
        )
        .appendField(L('chân ADC', 'ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('input_blocks');
      this.setTooltip(
        L(
          'Đọc độ nghiêng trục X hoặc Y của cần gạt Joystick (-100 đến +100, vị trí giữa là 0).',
          'Read X or Y tilt position of a 2-axis Joystick module (-100 to +100, center is 0).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_joystick_sw_pressed'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nút nhấn Cần gạt Joystick chân SW', 'Joystick Push Button SW pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('đang bấm?', 'pressed?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('input_blocks');
      this.setTooltip(
        L(
          'Kiểm tra nút nhấn khi ấn thẳng xuống cần điều khiển Joystick (chân SW, PULL_UP).',
          'Check if the center push-button on a Joystick module (SW pin, active-LOW) is pressed.',
        ),
      );
    },
  };

  // =========================================================================
  // 5. Display, Light & Audio Modules (Output)
  // (LED, Common Cathode RGB, 6812 RGB, Traffic Lights, Laser, HT16K33 8x8, TM1650 4-Digit, LCD_128X32_DOT, Active Buzzer, 8002b Amp)
  // =========================================================================
  Blockly.Blocks['esp32_led_module'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Module Đèn LED đơn chân', 'LED Module pin'))
        .appendField(digitalOutPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('BẬT SÁNG (ON)', 'ON (HIGH)'), '1'],
            [L('TẮT (OFF)', 'OFF (LOW)'), '0'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Bật hoặc tắt Module Đèn LED đơn kết nối ở chân GPIO.',
          'Turn an external single-color LED Module ON or OFF.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_led_brightness'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('BRIGHTNESS')
        .setCheck('Number')
        .appendField(L('Module Đèn LED chân PWM', 'LED Module PWM pin'))
        .appendField(pwmPinField(), 'PIN')
        .appendField(L('độ sáng (%)', 'brightness (%)'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Điều chỉnh độ sáng mượt cho Module Đèn LED từ 0% đến 100% bằng xung PWM.',
          'Dim or brighten an LED Module from 0% to 100% using PWM.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_rgb_led_module'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('LED RGB (Common Cathode) chân R', 'Common Cathode RGB pins R'))
        .appendField(pwmPinField(), 'R_PIN')
        .appendField('G')
        .appendField(pwmPinField(), 'G_PIN')
        .appendField('B')
        .appendField(pwmPinField(), 'B_PIN');
      this.appendValueInput('R').setCheck('Number').appendField(L('màu Đỏ', 'Red'));
      this.appendValueInput('G').setCheck('Number').appendField(L('Lục', 'Green'));
      this.appendValueInput('B').setCheck('Number').appendField(L('Lam', 'Blue'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Pha màu 0-255 cho Module LED 3 màu Common Cathode RGB (Đỏ - Lục - Lam, chân âm chung GND).',
          'Mix RGB color (0-255 per channel) on a 3-pin Common Cathode RGB LED Module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_sk6812_set_pixel'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('LED 6812 RGB (SK6812/NeoPixel) chân', '6812 RGB (SK6812/NeoPixel) pin'))
        .appendField(digitalOutPinField(), 'PIN');
      this.appendValueInput('COUNT').setCheck('Number').appendField(L('số bóng', 'count'));
      this.appendValueInput('INDEX').setCheck('Number').appendField(L('bóng #', 'pixel #'));
      this.appendValueInput('R').setCheck('Number').appendField('R');
      this.appendValueInput('G').setCheck('Number').appendField('G');
      this.appendValueInput('B').setCheck('Number').appendField('B');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Đặt màu RGB (0-255) cho từng bóng LED địa chỉ thông minh SK6812 / WS2812B NeoPixel (bóng đầu tiên là 0).',
          'Set RGB color (0-255) of an individual addressable SK6812 / WS2812B NeoPixel LED (0-indexed).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_sk6812_fill'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('LED 6812 RGB (SK6812/NeoPixel) chân', '6812 RGB (SK6812/NeoPixel) pin'))
        .appendField(digitalOutPinField(), 'PIN');
      this.appendValueInput('COUNT').setCheck('Number').appendField(L('số bóng', 'count'));
      this.appendValueInput('R').setCheck('Number').appendField(L('tô tất cả R', 'fill R'));
      this.appendValueInput('G').setCheck('Number').appendField('G');
      this.appendValueInput('B').setCheck('Number').appendField('B');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Đổi màu đồng loạt toàn bộ dải/module LED địa chỉ SK6812 / NeoPixel (đặt 0,0,0 để tắt).',
          'Fill all pixels on an SK6812 / NeoPixel addressable RGB module with one RGB color (0,0,0 to clear).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_traffic_lights'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Module Đèn giao thông Đỏ', 'Traffic Lights Red'))
        .appendField(digitalOutPinField(), 'R_PIN')
        .appendField(L('Vàng', 'Yellow'))
        .appendField(digitalOutPinField(), 'Y_PIN')
        .appendField(L('Xanh', 'Green'))
        .appendField(digitalOutPinField(), 'G_PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Đèn Đỏ sáng (Dừng)', 'Red ON (Stop)'), 'RED'],
            [L('Đèn Vàng sáng (Chờ)', 'Yellow ON (Wait)'), 'YELLOW'],
            [L('Đèn Xanh sáng (Đi)', 'Green ON (Go)'), 'GREEN'],
            [L('Tắt cả 3 đèn', 'All OFF'), 'OFF'],
            [L('Bật sáng cả 3 đèn', 'All ON'), 'ALL'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Điều khiển trực tiếp Module Đèn giao thông 3 màu (Đỏ - Vàng - Xanh).',
          'Control a 3-LED Traffic Lights Module (Red, Yellow, Green).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_laser_module'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Module Phát tia Laser đỏ chân', 'Laser Emitter Module pin'))
        .appendField(digitalOutPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('PHÁT TIA LASER (ON)', 'LASER ON'), '1'],
            [L('TẮT LASER (OFF)', 'LASER OFF'), '0'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Bật hoặc tắt đầu phát tia Laser đỏ 650nm (Lưu ý: không chiếu trực tiếp vào mắt).',
          'Turn a 650nm red Laser Emitter module ON or OFF (do not point directly at eyes).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ht16k33_icon'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Ma trận LED 8x8 HT16K33 (I2C 0x70) hiện hình', 'HT16K33 8x8 Dot Matrix (I2C 0x70) show'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Trái tim (Heart)', 'Heart'), 'HEART'],
            [L('Mặt cười (Smile)', 'Smile'), 'SMILE'],
            [L('Mặt buồn (Sad)', 'Sad'), 'SAD'],
            [L('Mũi tên lên (Arrow)', 'Arrow Up'), 'ARROW'],
            [L('Dấu tích Đúng (Check)', 'Checkmark'), 'CHECK'],
            [L('Chữ X Cảnh báo (Cross)', 'Cross X'), 'CROSS'],
            [L('Sáng toàn bộ (Full)', 'Full Lit'), 'FULL'],
          ]),
          'ICON',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('display_blocks');
      this.setTooltip(
        L(
          'Hiển thị biểu tượng đồ họa 8x8 trên Module Ma trận LED 8x8 HT16K33 qua giao tiếp I2C (0x70).',
          'Display an 8x8 pixel icon on an HT16K33 8x8 LED Dot Matrix module over I2C (0x70).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ht16k33_clear'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        L('Xóa tắt Ma trận LED 8x8 HT16K33 (I2C 0x70)', 'Clear HT16K33 8x8 Dot Matrix (I2C 0x70)'),
      );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('display_blocks');
      this.setTooltip(
        L(
          'Tắt toàn bộ 64 điểm LED trên Ma trận 8x8 HT16K33.',
          'Clear all 64 LEDs on the HT16K33 8x8 Dot Matrix module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_tm1650_number'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('NUM')
        .setCheck('Number')
        .appendField(L('LED 7 đoạn 4 số TM1650 (I2C) hiện số', 'TM1650 4-Digit Tube (I2C) show number'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('display_blocks');
      this.setTooltip(
        L(
          'Hiển thị số nguyên (-999 đến 9999) lên Module LED 7 đoạn 4 số TM1650 qua chân I2C (SDA/SCL).',
          'Display an integer (-999 to 9999) on a TM1650 4-Digit 7-Segment Tube Display via I2C (SDA/SCL).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_tm1650_clear'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        L('Xóa tắt LED 7 đoạn 4 số TM1650 (I2C)', 'Clear TM1650 4-Digit Tube Display (I2C)'),
      );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('display_blocks');
      this.setTooltip(
        L(
          'Tắt toàn bộ các thanh LED trên màn hình 4 số TM1650.',
          'Blank all 4 digits on the TM1650 7-segment tube display.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd128x32_text'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('TEXT').appendField(
        L('Màn hình LCD_128X32_DOT (I2C) in chữ', 'LCD_128X32_DOT (I2C) print'),
      );
      this.appendDummyInput()
        .appendField(L('dòng', 'line'))
        .appendField(
          new Blockly.FieldDropdown([
            ['0', '0'],
            ['1', '1'],
            ['2', '2'],
            ['3', '3'],
          ]),
          'LINE',
        );
      this.appendValueInput('X').setCheck('Number').appendField('X');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Hiển thị văn bản lên màn hình tinh thể lỏng đồ họa LCD_128X32_DOT (ST7567S 0x3F / I2C 128x32) tại dòng 0..3.',
          'Print text on an LCD_128X32_DOT graphic dot-matrix LCD module (ST7567S 0x3F / 128x32 I2C) on line 0..3.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lcd128x32_clear'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        L('Xóa sạch màn hình LCD_128X32_DOT (I2C)', 'Clear LCD_128X32_DOT Display (I2C)'),
      );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(
        L(
          'Xóa toàn bộ điểm ảnh trên màn hình đồ họa LCD_128X32_DOT.',
          'Clear all pixels on the LCD_128X32_DOT graphic LCD screen.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_active_buzzer'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Còi chíp chủ động (Active Buzzer) chân', 'Active Buzzer pin'))
        .appendField(digitalOutPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('KÊU BÍP (ON)', 'BEEP ON'), '1'],
            [L('TẮT CÒI (OFF)', 'MUTE OFF'), '0'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Bật hoặc tắt còi chíp chủ động Active Buzzer (tự phát tiếng kêu khi cấp mức CAO).',
          'Turn an Active Buzzer module ON or OFF.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_active_buzzer_beep'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('MS')
        .setCheck('Number')
        .appendField(L('Còi Active Buzzer chân', 'Active Buzzer pin'))
        .appendField(digitalOutPinField(), 'PIN')
        .appendField(L('kêu bíp trong (ms)', 'beep for (ms)'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Phát một tiếng bíp cảnh báo trên Active Buzzer trong khoảng mili-giây chỉ định rồi tự tắt.',
          'Sound a timed alert beep on an Active Buzzer for the specified milliseconds.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_amp8002b_tone'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('FREQ')
        .setCheck('Number')
        .appendField(L('Loa khuếch đại 8002B Audio chân PWM', '8002b Audio Amplifier PWM pin'))
        .appendField(pwmPinField(), 'PIN')
        .appendField(L('phát tần số (Hz)', 'tone (Hz)'));
      this.appendValueInput('MS').setCheck('Number').appendField(L('trong (ms)', 'for (ms)'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Phát nốt nhạc / âm thanh theo tần số Hz qua mạch khuếch đại công suất 8002B kèm loa mini.',
          'Play an audio tone (Hz) for a duration (ms) through an 8002b Audio Power Amplifier speaker module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_amp8002b_stop'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Tắt âm thanh Mạch Loa 8002B chân', 'Stop 8002b Audio Amplifier pin'))
        .appendField(pwmPinField(), 'PIN');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('output_blocks');
      this.setTooltip(
        L(
          'Ngắt xung âm thanh trên mạch khuếch đại loa 8002B.',
          'Stop tone output on the 8002b Audio Power Amplifier module.',
        ),
      );
    },
  };

  // =========================================================================
  // 6. Actuators & Switching
  // (Relay Module, Servo 9G, 130 DC Fan Motor)
  // =========================================================================
  Blockly.Blocks['esp32_relay_module'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Module Rơ-le (Relay) chân', 'Relay Module pin'))
        .appendField(digitalOutPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('ĐÓNG TIẾP ĐIỂM (ON)', 'SWITCH ON (CLOSE)'), '1'],
            [L('NGẮT TIẾP ĐIỂM (OFF)', 'SWITCH OFF (OPEN)'), '0'],
          ]),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('actuator_blocks');
      this.setTooltip(
        L(
          'Đóng hoặc ngắt rơ-le điện từ để điều khiển tải công suất lớn (đèn, máy bơm, quạt).',
          'Switch a Relay Module ON or OFF to control high-power loads (pumps, lamps, fans).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_motor130_speed'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Động cơ quạt 130 Motor chân INA', '130 DC Fan Motor pins INA'))
        .appendField(pwmPinField(), 'INA')
        .appendField('INB')
        .appendField(pwmPinField(), 'INB')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Quay Thuận (Forward)', 'Forward'), 'FWD'],
            [L('Quay Ngược (Reverse)', 'Reverse'), 'REV'],
          ]),
          'DIR',
        );
      this.appendValueInput('SPEED').setCheck('Number').appendField(L('tốc độ (%)', 'speed (%)'));
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('actuator_blocks');
      this.setTooltip(
        L(
          'Điều khiển chiều quay và tốc độ PWM (0 - 100%) cho Module Động cơ DC 130 kèm cánh quạt (2 chân INA / INB).',
          'Control spin direction and PWM speed (0 - 100%) of a 130 DC Motor fan module (INA / INB driver).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_motor130_stop'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Dừng Động cơ quạt 130 Motor chân INA', 'Stop 130 DC Fan Motor pins INA'))
        .appendField(pwmPinField(), 'INA')
        .appendField('INB')
        .appendField(pwmPinField(), 'INB');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('actuator_blocks');
      this.setTooltip(
        L(
          'Ngắt cả 2 pha INA và INB để dừng hẳn Động cơ DC 130.',
          'Set both INA and INB LOW to stop the 130 DC Motor.',
        ),
      );
    },
  };
}
