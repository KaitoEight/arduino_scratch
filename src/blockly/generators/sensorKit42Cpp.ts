import type * as Blockly from 'blockly';

const ORDER_ATOMIC = 0;
const ORDER_MULTIPLICATIVE = 2;
const ORDER_RELATIONAL = 4;
const ORDER_NONE = 99;

export interface ArduinoKitGenHost {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  forBlock: Record<string, (block: Blockly.Block, generator: any) => [string, number] | string | null>;
  addInclude(key: string, line: string): void;
  addGlobal(key: string, code: string): void;
  addSetup(key: string, line: string): void;
  valueToCode(block: Blockly.Block, name: string, outerOrder: number): string;
}

export function registerSensorKit42Arduino(gen: ArduinoKitGenHost): void {
  // =========================================================================
  // 1. Environment & Gas (MQ-2, MQ-3, Steam, Analog Flame)
  // =========================================================================
  gen.forBlock['esp32_mq2_gas_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_mq3_alcohol_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_steam_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_flame_analog_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  // =========================================================================
  // 2. Motion, Distance & Force
  // =========================================================================
  gen.forBlock['esp32_obstacle_avoidance'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_line_tracking'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const target = block.getFieldValue('TARGET');
    gen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`(digitalRead(${pin}) == ${target === 'BLACK' ? 'HIGH' : 'LOW'})`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_photo_interrupter'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`(digitalRead(${pin}) == HIGH)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_tilt_sensor'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_collision_sensor'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  // =========================================================================
  // 3. Magnetic, Sound & Identification
  // =========================================================================
  gen.forBlock['esp32_hall_sensor'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_reed_switch'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  const ensureArduinoRfid = (bus: string, cs: string): string => {
    if (bus === 'I2C') {
      gen.addInclude('wire', '#include <Wire.h>');
      gen.addInclude('mfrc522_i2c', '#include <MFRC522_I2C.h>');
      gen.addGlobal(
        'rfid_i2c_obj',
        [
          'MFRC522_I2C mfrc522_i2c(0x28, -1);',
          'String readRfidUidI2C() {',
          '  if (!mfrc522_i2c.PICC_IsNewCardPresent() || !mfrc522_i2c.PICC_ReadCardSerial()) return "";',
          '  String s = "";',
          '  for (byte i = 0; i < mfrc522_i2c.uid.size; i++) {',
          '    if (mfrc522_i2c.uid.uidByte[i] < 0x10) s += "0";',
          '    s += String(mfrc522_i2c.uid.uidByte[i], HEX);',
          '  }',
          '  s.toUpperCase(); return s;',
          '}',
        ].join('\n'),
      );
      gen.addSetup('wire', 'Wire.begin();');
      gen.addSetup('rfid_i2c_init', 'mfrc522_i2c.PCD_Init();');
      return 'readRfidUidI2C()';
    }
    gen.addInclude('spi', '#include <SPI.h>');
    gen.addInclude('mfrc522', '#include <MFRC522.h>');
    gen.addGlobal(
      `rfid_spi_${cs}`,
      [
        `MFRC522 mfrc522_${cs}(${cs}, 9);`,
        `String readRfidUid_${cs}() {`,
        `  if (!mfrc522_${cs}.PICC_IsNewCardPresent() || !mfrc522_${cs}.PICC_ReadCardSerial()) return "";`,
        '  String s = "";',
        `  for (byte i = 0; i < mfrc522_${cs}.uid.size; i++) {`,
        `    if (mfrc522_${cs}.uid.uidByte[i] < 0x10) s += "0";`,
        `    s += String(mfrc522_${cs}.uid.uidByte[i], HEX);`,
        '  }',
        '  s.toUpperCase(); return s;',
        '}',
      ].join('\n'),
    );
    gen.addSetup('spi', 'SPI.begin();');
    gen.addSetup(`rfid_spi_init_${cs}`, `mfrc522_${cs}.PCD_Init();`);
    return `readRfidUid_${cs}()`;
  };

  gen.forBlock['esp32_rfid_card_present'] = (block) => {
    const expr = ensureArduinoRfid(block.getFieldValue('BUS'), block.getFieldValue('CS'));
    return [`(${expr}.length() > 0)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_rfid_read_uid'] = (block) => {
    const expr = ensureArduinoRfid(block.getFieldValue('BUS'), block.getFieldValue('CS'));
    return [expr, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_ir_recv_code'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addInclude('irremote', '#include <IRremote.hpp>');
    gen.addSetup('ir_init', `IrReceiver.begin(${pin}, DISABLE_LED_FEEDBACK);`);
    gen.addGlobal(
      'helper_ir_code',
      'int readIrNecCode() { if (!IrReceiver.decode()) return -1; int cmd = IrReceiver.decodedIRData.command; IrReceiver.resume(); return cmd; }',
    );
    return ['readIrNecCode()', ORDER_ATOMIC];
  };

  const ensureArduinoDs1307 = () => {
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addGlobal(
      'helper_ds1307',
      [
        'uint8_t bcd2dec(uint8_t b) { return ((b >> 4) * 10) + (b & 0x0F); }',
        'uint8_t dec2bcd(int d) { return (uint8_t)(((d / 10) << 4) | (d % 10)); }',
        'void setDS1307(int yr, int mo, int dy, int hr, int mn, int sc) {',
        '  Wire.beginTransmission(0x68); Wire.write(0x00);',
        '  Wire.write(dec2bcd(sc) & 0x7F); Wire.write(dec2bcd(mn)); Wire.write(dec2bcd(hr));',
        '  Wire.write(1); Wire.write(dec2bcd(dy)); Wire.write(dec2bcd(mo)); Wire.write(dec2bcd(yr % 100));',
        '  Wire.endTransmission();',
        '}',
        'int readDS1307(char f) {',
        '  Wire.beginTransmission(0x68); Wire.write(0x00); Wire.endTransmission(false);',
        '  Wire.requestFrom((uint8_t)0x68, (uint8_t)7);',
        '  uint8_t d[7]; for (int i = 0; i < 7; i++) d[i] = Wire.read();',
        '  if (f == \'S\') return bcd2dec(d[0] & 0x7F);',
        '  if (f == \'I\') return bcd2dec(d[1] & 0x7F);',
        '  if (f == \'H\') return bcd2dec(d[2] & 0x3F);',
        '  if (f == \'D\') return bcd2dec(d[4] & 0x3F);',
        '  if (f == \'O\') return bcd2dec(d[5] & 0x1F);',
        '  return 2000 + bcd2dec(d[6]);',
        '}',
      ].join('\n'),
    );
  };

  gen.forBlock['esp32_ds1307_set'] = (block) => {
    ensureArduinoDs1307();
    const yr = gen.valueToCode(block, 'YEAR', ORDER_NONE) || '2026';
    const mo = gen.valueToCode(block, 'MONTH', ORDER_NONE) || '1';
    const dy = gen.valueToCode(block, 'DAY', ORDER_NONE) || '1';
    const hr = gen.valueToCode(block, 'HOUR', ORDER_NONE) || '12';
    const mn = gen.valueToCode(block, 'MIN', ORDER_NONE) || '0';
    const sc = gen.valueToCode(block, 'SEC', ORDER_NONE) || '0';
    return `setDS1307((int)(${yr}), (int)(${mo}), (int)(${dy}), (int)(${hr}), (int)(${mn}), (int)(${sc}));\n`;
  };

  gen.forBlock['esp32_ds1307_read'] = (block) => {
    ensureArduinoDs1307();
    const field = block.getFieldValue('FIELD');
    const codeChar =
      field === 'SEC' ? 'S' : field === 'MIN' ? 'I' : field === 'HOUR' ? 'H' : field === 'DAY' ? 'D' : field === 'MONTH' ? 'O' : 'Y';
    return [`readDS1307('${codeChar}')`, ORDER_ATOMIC];
  };

  // =========================================================================
  // 4. Communication & Input
  // =========================================================================
  const ensureArduinoAdBtn = () => {
    gen.addGlobal(
      'helper_ad_btn',
      [
        'int readAdButton5Ch(int pin) {',
        '  float r = analogRead(pin) / 1023.0;',
        '  if (r < 0.08) return 1;',
        '  if (r < 0.22) return 2;',
        '  if (r < 0.42) return 3;',
        '  if (r < 0.65) return 4;',
        '  if (r < 0.88) return 5;',
        '  return 0;',
        '}',
      ].join('\n'),
    );
  };

  gen.forBlock['esp32_ad_button_5ch'] = (block) => {
    ensureArduinoAdBtn();
    const pin = block.getFieldValue('PIN');
    return [`readAdButton5Ch(${pin})`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_ad_button_is_pressed'] = (block) => {
    ensureArduinoAdBtn();
    const pin = block.getFieldValue('PIN');
    const key = block.getFieldValue('KEY');
    return [`(readAdButton5Ch(${pin}) == ${key})`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_potentiometer_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    if (mode === 'RAW') return [`analogRead(${pin})`, ORDER_ATOMIC];
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_encoder_sw_pressed'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_joystick_axis_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`constrain(map(analogRead(${pin}), 0, 1023, -100, 100), -100, 100)`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_joystick_sw_pressed'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  // =========================================================================
  // 5. Display, Light & Audio (Output)
  // =========================================================================
  gen.forBlock['esp32_led_module'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const high = block.getFieldValue('STATE') === '1' ? 'HIGH' : 'LOW';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, ${high});\n`;
  };

  gen.forBlock['esp32_led_brightness'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const br = gen.valueToCode(block, 'BRIGHTNESS', ORDER_NONE) || '100';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `analogWrite(${pin}, map(constrain((int)(${br}), 0, 100), 0, 100, 0, 255));\n`;
  };

  gen.forBlock['esp32_rgb_led_module'] = (block) => {
    const rPin = block.getFieldValue('R_PIN');
    const gPin = block.getFieldValue('G_PIN');
    const bPin = block.getFieldValue('B_PIN');
    const r = gen.valueToCode(block, 'R', ORDER_NONE) || '255';
    const g = gen.valueToCode(block, 'G', ORDER_NONE) || '0';
    const b = gen.valueToCode(block, 'B', ORDER_NONE) || '0';
    gen.addSetup(`pin_out_${rPin}`, `pinMode(${rPin}, OUTPUT);`);
    gen.addSetup(`pin_out_${gPin}`, `pinMode(${gPin}, OUTPUT);`);
    gen.addSetup(`pin_out_${bPin}`, `pinMode(${bPin}, OUTPUT);`);
    return `analogWrite(${rPin}, constrain((int)(${r}), 0, 255)); analogWrite(${gPin}, constrain((int)(${g}), 0, 255)); analogWrite(${bPin}, constrain((int)(${b}), 0, 255));\n`;
  };

  gen.forBlock['esp32_sk6812_set_pixel'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const count = gen.valueToCode(block, 'COUNT', ORDER_NONE) || '4';
    const idx = gen.valueToCode(block, 'INDEX', ORDER_NONE) || '0';
    const r = gen.valueToCode(block, 'R', ORDER_NONE) || '0';
    const g = gen.valueToCode(block, 'G', ORDER_NONE) || '180';
    const b = gen.valueToCode(block, 'B', ORDER_NONE) || '160';
    gen.addInclude('neopixel', '#include <Adafruit_NeoPixel.h>');
    gen.addGlobal(`np_${pin}`, `Adafruit_NeoPixel strip_${pin}(64, ${pin}, NEO_GRB + NEO_KHZ800);`);
    gen.addSetup(`np_init_${pin}`, `strip_${pin}.begin(); strip_${pin}.show();`);
    return `strip_${pin}.updateLength(max(1, (int)(${count}))); strip_${pin}.setPixelColor((int)(${idx}), strip_${pin}.Color(constrain((int)(${r}),0,255), constrain((int)(${g}),0,255), constrain((int)(${b}),0,255))); strip_${pin}.show();\n`;
  };

  gen.forBlock['esp32_sk6812_fill'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const count = gen.valueToCode(block, 'COUNT', ORDER_NONE) || '4';
    const r = gen.valueToCode(block, 'R', ORDER_NONE) || '0';
    const g = gen.valueToCode(block, 'G', ORDER_NONE) || '180';
    const b = gen.valueToCode(block, 'B', ORDER_NONE) || '160';
    gen.addInclude('neopixel', '#include <Adafruit_NeoPixel.h>');
    gen.addGlobal(`np_${pin}`, `Adafruit_NeoPixel strip_${pin}(64, ${pin}, NEO_GRB + NEO_KHZ800);`);
    gen.addSetup(`np_init_${pin}`, `strip_${pin}.begin(); strip_${pin}.show();`);
    return `strip_${pin}.updateLength(max(1, (int)(${count}))); strip_${pin}.fill(strip_${pin}.Color(constrain((int)(${r}),0,255), constrain((int)(${g}),0,255), constrain((int)(${b}),0,255))); strip_${pin}.show();\n`;
  };

  gen.forBlock['esp32_traffic_lights'] = (block) => {
    const rPin = block.getFieldValue('R_PIN');
    const yPin = block.getFieldValue('Y_PIN');
    const gPin = block.getFieldValue('G_PIN');
    const st = block.getFieldValue('STATE');
    gen.addSetup(`pin_out_${rPin}`, `pinMode(${rPin}, OUTPUT);`);
    gen.addSetup(`pin_out_${yPin}`, `pinMode(${yPin}, OUTPUT);`);
    gen.addSetup(`pin_out_${gPin}`, `pinMode(${gPin}, OUTPUT);`);
    const rv = st === 'RED' || st === 'ALL' ? 'HIGH' : 'LOW';
    const yv = st === 'YELLOW' || st === 'ALL' ? 'HIGH' : 'LOW';
    const gv = st === 'GREEN' || st === 'ALL' ? 'HIGH' : 'LOW';
    return `digitalWrite(${rPin}, ${rv}); digitalWrite(${yPin}, ${yv}); digitalWrite(${gPin}, ${gv});\n`;
  };

  gen.forBlock['esp32_laser_module'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const high = block.getFieldValue('STATE') === '1' ? 'HIGH' : 'LOW';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, ${high});\n`;
  };

  const ensureArduinoHt16k33 = () => {
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('ht16_init', 'Wire.beginTransmission(0x70); Wire.write(0x21); Wire.endTransmission(); Wire.beginTransmission(0x70); Wire.write(0x81); Wire.endTransmission(); Wire.beginTransmission(0x70); Wire.write(0xEF); Wire.endTransmission();');
    gen.addGlobal(
      'helper_ht16k33',
      [
        'void ht16k33Show(const uint8_t rows[8]) {',
        '  Wire.beginTransmission(0x70); Wire.write(0x00);',
        '  for (int i = 0; i < 8; i++) { uint8_t b = rows[i]; Wire.write(((b >> 1) | ((b & 1) << 7)) & 0xFF); Wire.write(0x00); }',
        '  Wire.endTransmission();',
        '}',
        'const uint8_t HT_HEART[8] = {0x00,0x66,0xFF,0xFF,0xFF,0x7E,0x3C,0x18};',
        'const uint8_t HT_SMILE[8] = {0x3C,0x42,0xA5,0x81,0xA5,0x99,0x42,0x3C};',
        'const uint8_t HT_SAD[8]   = {0x3C,0x42,0xA5,0x81,0x99,0xA5,0x42,0x3C};',
        'const uint8_t HT_ARROW[8] = {0x18,0x3C,0x7E,0xDB,0x18,0x18,0x18,0x18};',
        'const uint8_t HT_CHECK[8] = {0x00,0x01,0x03,0x86,0xCC,0x78,0x30,0x00};',
        'const uint8_t HT_CROSS[8] = {0x81,0x42,0x24,0x18,0x18,0x24,0x42,0x81};',
        'const uint8_t HT_FULL[8]  = {0xFF,0xFF,0xFF,0xFF,0xFF,0xFF,0xFF,0xFF};',
        'const uint8_t HT_CLEAR[8] = {0,0,0,0,0,0,0,0};',
      ].join('\n'),
    );
  };

  gen.forBlock['esp32_ht16k33_icon'] = (block) => {
    ensureArduinoHt16k33();
    const icon = block.getFieldValue('ICON');
    return `ht16k33Show(HT_${icon});\n`;
  };

  gen.forBlock['esp32_ht16k33_clear'] = () => {
    ensureArduinoHt16k33();
    return 'ht16k33Show(HT_CLEAR);\n';
  };

  const ensureArduinoTm1650 = () => {
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addGlobal(
      'helper_tm1650',
      [
        'uint8_t tmSeg(char c) {',
        '  const uint8_t lut[10] = {0x3F,0x06,0x5B,0x4F,0x66,0x6D,0x7D,0x07,0x7F,0x6F};',
        '  if (c >= \'0\' && c <= \'9\') return lut[c - \'0\'];',
        '  return c == \'-\' ? 0x40 : 0x00;',
        '}',
        'void tm1650Show(long val, bool blank) {',
        '  Wire.beginTransmission(0x24); Wire.write(0x31); Wire.endTransmission();',
        '  char buf[8] = "    ";',
        '  if (!blank) snprintf(buf, sizeof(buf), "%4ld", constrain(val, -999L, 9999L));',
        '  const uint8_t addrs[4] = {0x34, 0x35, 0x36, 0x37};',
        '  for (int i = 0; i < 4; i++) { Wire.beginTransmission(addrs[i]); Wire.write(tmSeg(buf[i])); Wire.endTransmission(); }',
        '}',
      ].join('\n'),
    );
  };

  gen.forBlock['esp32_tm1650_number'] = (block) => {
    ensureArduinoTm1650();
    const num = gen.valueToCode(block, 'NUM', ORDER_NONE) || '0';
    return `tm1650Show((long)round(${num}), false);\n`;
  };

  gen.forBlock['esp32_tm1650_clear'] = () => {
    ensureArduinoTm1650();
    return 'tm1650Show(0, true);\n';
  };

  const ensureArduinoLcd128x32 = () => {
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('u8g2', '#include <U8g2lib.h>');
    gen.addGlobal('lcd128_obj', 'U8G2_ST7567_OS12864_F_HW_I2C lcd128(U8G2_R0, U8X8_PIN_NONE);');
    gen.addSetup('lcd128_init', 'lcd128.setI2CAddress(0x3F * 2); lcd128.begin(); lcd128.setFont(u8g2_font_6x10_tf);');
  };

  gen.forBlock['esp32_lcd128x32_text'] = (block) => {
    ensureArduinoLcd128x32();
    const text = gen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    const line = Number(block.getFieldValue('LINE') ?? 0);
    const x = gen.valueToCode(block, 'X', ORDER_NONE) || '0';
    const y = (line + 1) * 8;
    return `lcd128.setDrawColor(0); lcd128.drawBox((int)(${x}), ${line * 8}, 128, 8); lcd128.setDrawColor(1); lcd128.setCursor((int)(${x}), ${y}); lcd128.print(${text}); lcd128.sendBuffer();\n`;
  };

  gen.forBlock['esp32_lcd128x32_clear'] = () => {
    ensureArduinoLcd128x32();
    return 'lcd128.clearBuffer(); lcd128.sendBuffer();\n';
  };

  gen.forBlock['esp32_active_buzzer'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const high = block.getFieldValue('STATE') === '1' ? 'HIGH' : 'LOW';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, ${high});\n`;
  };

  gen.forBlock['esp32_active_buzzer_beep'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const ms = gen.valueToCode(block, 'MS', ORDER_NONE) || '200';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, HIGH); delay((unsigned long)(${ms})); digitalWrite(${pin}, LOW);\n`;
  };

  gen.forBlock['esp32_amp8002b_tone'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const freq = gen.valueToCode(block, 'FREQ', ORDER_NONE) || '523';
    const ms = gen.valueToCode(block, 'MS', ORDER_NONE) || '250';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `tone(${pin}, (unsigned int)(${freq}), (unsigned long)(${ms})); delay((unsigned long)(${ms})); noTone(${pin});\n`;
  };

  gen.forBlock['esp32_amp8002b_stop'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return `noTone(${pin});\n`;
  };

  // =========================================================================
  // 6. Actuators & Switching
  // =========================================================================
  gen.forBlock['esp32_relay_module'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const high = block.getFieldValue('STATE') === '1' ? 'HIGH' : 'LOW';
    gen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, ${high});\n`;
  };

  gen.forBlock['esp32_motor130_speed'] = (block) => {
    const ina = block.getFieldValue('INA');
    const inb = block.getFieldValue('INB');
    const dir = block.getFieldValue('DIR');
    const speed = gen.valueToCode(block, 'SPEED', ORDER_NONE) || '80';
    gen.addSetup(`pin_out_${ina}`, `pinMode(${ina}, OUTPUT);`);
    gen.addSetup(`pin_out_${inb}`, `pinMode(${inb}, OUTPUT);`);
    if (dir === 'FWD') {
      return `analogWrite(${ina}, map(constrain((int)(${speed}), 0, 100), 0, 100, 0, 255)); analogWrite(${inb}, 0);\n`;
    }
    return `analogWrite(${ina}, 0); analogWrite(${inb}, map(constrain((int)(${speed}), 0, 100), 0, 100, 0, 255));\n`;
  };

  gen.forBlock['esp32_motor130_stop'] = (block) => {
    const ina = block.getFieldValue('INA');
    const inb = block.getFieldValue('INB');
    gen.addSetup(`pin_out_${ina}`, `pinMode(${ina}, OUTPUT);`);
    gen.addSetup(`pin_out_${inb}`, `pinMode(${inb}, OUTPUT);`);
    return `analogWrite(${ina}, 0); analogWrite(${inb}, 0);\n`;
  };
}
