import type * as Blockly from 'blockly';

const ORDER_ATOMIC = 0;
const ORDER_MULTIPLICATIVE = 2;
const ORDER_RELATIONAL = 4;

export interface ArduinoGenHost {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  forBlock: Record<string, (block: Blockly.Block, generator: any) => [string, number] | string | null>;
  addInclude(key: string, line: string): void;
  addGlobal(key: string, code: string): void;
  addSetup(key: string, line: string): void;
}

export function registerExtraArduinoSensors(gen: ArduinoGenHost): void {
  // 1. AHT10 / AHT20 (I2C 0x38)
  gen.forBlock['esp32_aht20_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addGlobal(
      'helper_aht20',
      [
        'float readAHT20(bool hum) {',
        '  Wire.beginTransmission(0x38); Wire.write(0xAC); Wire.write(0x33); Wire.write(0x00); Wire.endTransmission();',
        '  delay(80); Wire.requestFrom((uint8_t)0x38, (uint8_t)6);',
        '  uint8_t d[6]; for (int i = 0; i < 6; i++) d[i] = Wire.read();',
        '  if (hum) return (((uint32_t)d[1] << 12) | ((uint32_t)d[2] << 4) | (d[3] >> 4)) * 100.0 / 1048576.0;',
        '  return ((((uint32_t)(d[3] & 0x0F)) << 16) | ((uint32_t)d[4] << 8) | d[5]) * 200.0 / 1048576.0 - 50.0;',
        '}',
      ].join('\n'),
    );
    return [`readAHT20(${metric === 'HUM' ? 'true' : 'false'})`, ORDER_ATOMIC];
  };

  // 2. SHT30 / SHT31 (I2C)
  gen.forBlock['esp32_sht3x_read'] = (block) => {
    const addr = block.getFieldValue('ADDR');
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addGlobal(
      'helper_sht3x',
      [
        'float readSHT3x(uint8_t addr, bool temp) {',
        '  Wire.beginTransmission(addr); Wire.write(0x2C); Wire.write(0x06); Wire.endTransmission();',
        '  delay(20); Wire.requestFrom(addr, (uint8_t)6);',
        '  uint8_t d[6]; for (int i = 0; i < 6; i++) d[i] = Wire.read();',
        '  if (temp) return -45.0 + 175.0 * (((uint16_t)d[0] << 8) | d[1]) / 65535.0;',
        '  return 100.0 * (((uint16_t)d[3] << 8) | d[4]) / 65535.0;',
        '}',
      ].join('\n'),
    );
    return [`readSHT3x(${addr}, ${metric === 'TEMP' ? 'true' : 'false'})`, ORDER_ATOMIC];
  };

  // 3. LM35 / TMP36
  gen.forBlock['esp32_lm35_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const model = block.getFieldValue('MODEL');
    if (model === 'TMP36') {
      return [`(((analogRead(${pin}) * 5000.0 / 1023.0) - 500.0) / 10.0)`, ORDER_MULTIPLICATIVE];
    }
    return [`(analogRead(${pin}) * 500.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  // 4. NTC 10K Thermistor
  gen.forBlock['esp32_ntc_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addInclude('math', '#include <math.h>');
    gen.addGlobal(
      'helper_ntc',
      [
        'float readNTC10K(int pin) {',
        '  int raw = constrain(analogRead(pin), 1, 1022);',
        '  float r = 10000.0 * raw / (1023.0 - raw);',
        '  return (1.0 / ((1.0 / 298.15) + log(r / 10000.0) / 3950.0)) - 273.15;',
        '}',
      ].join('\n'),
    );
    return [`readNTC10K(${pin})`, ORDER_ATOMIC];
  };

  // 5. MAX6675 K-Type Thermocouple
  gen.forBlock['esp32_max6675_read'] = (block) => {
    const sck = block.getFieldValue('SCK');
    const cs = block.getFieldValue('CS');
    const so = block.getFieldValue('SO');
    gen.addSetup(`pin_out_${sck}`, `pinMode(${sck}, OUTPUT);`);
    gen.addSetup(`pin_out_${cs}`, `pinMode(${cs}, OUTPUT); digitalWrite(${cs}, HIGH);`);
    gen.addSetup(`pin_in_${so}`, `pinMode(${so}, INPUT);`);
    gen.addGlobal(
      'helper_max6675',
      [
        'float readMAX6675(int sck, int cs, int so) {',
        '  uint16_t v = 0; digitalWrite(cs, LOW); delayMicroseconds(10);',
        '  for (int i = 0; i < 16; i++) {',
        '    digitalWrite(sck, HIGH); delayMicroseconds(10);',
        '    v = (v << 1) | digitalRead(so);',
        '    digitalWrite(sck, LOW); delayMicroseconds(10);',
        '  }',
        '  digitalWrite(cs, HIGH);',
        '  return (v & 0x4) ? -1.0 : (v >> 3) * 0.25;',
        '}',
      ].join('\n'),
    );
    return [`readMAX6675(${sck}, ${cs}, ${so})`, ORDER_ATOMIC];
  };

  // 6. TDS / EC Water Quality
  gen.forBlock['esp32_tds_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const unit = block.getFieldValue('UNIT') || 'TDS';
    gen.addGlobal(
      'helper_tds',
      [
        'float readTDS(int pin, bool ec) {',
        '  float v = analogRead(pin) * 5.0 / 1023.0;',
        '  float tds = (133.42 * v * v * v - 255.86 * v * v + 857.39 * v) * 0.5;',
        '  return ec ? (tds * 2.0) : tds;',
        '}',
      ].join('\n'),
    );
    return [`readTDS(${pin}, ${unit === 'EC' ? 'true' : 'false'})`, ORDER_ATOMIC];
  };

  // 7. Water pH
  gen.forBlock['esp32_ph_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(7.0 + ((2.5 - (analogRead(${pin}) * 5.0 / 1023.0)) / 0.18))`, ORDER_MULTIPLICATIVE];
  };

  // 8. Water Turbidity
  gen.forBlock['esp32_turbidity_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`constrain((1023 - analogRead(${pin})) * 100.0 / 1023.0, 0, 100)`, ORDER_ATOMIC];
  };

  // 9. YF-S201 Water Flow
  gen.forBlock['esp32_water_flow_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    gen.addGlobal(
      'helper_flow',
      [
        'float readWaterFlow(int pin) {',
        '  unsigned long t0 = millis(); int cnt = 0, last = digitalRead(pin);',
        '  while (millis() - t0 < 250) {',
        '    int cur = digitalRead(pin);',
        '    if (cur != last && cur == HIGH) cnt++;',
        '    last = cur;',
        '  }',
        '  return (cnt * 4.0) / 7.5;',
        '}',
      ].join('\n'),
    );
    return [`readWaterFlow(${pin})`, ORDER_ATOMIC];
  };

  // 10. UV Index
  gen.forBlock['esp32_uv_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`((analogRead(${pin}) * 5.0 / 1023.0) / 0.1)`, ORDER_MULTIPLICATIVE];
  };

  // 11. TCS34725 RGB Color
  gen.forBlock['esp32_tcs34725_read'] = (block) => {
    const ch = block.getFieldValue('CHANNEL');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('tcs_init', 'Wire.beginTransmission(0x29); Wire.write(0x80); Wire.write(0x03); Wire.endTransmission();');
    gen.addGlobal(
      'helper_tcs34725',
      [
        'int readTCS34725(char ch) {',
        '  Wire.beginTransmission(0x29); Wire.write(0x94); Wire.endTransmission(false);',
        '  Wire.requestFrom((uint8_t)0x29, (uint8_t)8);',
        '  uint16_t v[4]; for (int i = 0; i < 4; i++) { uint8_t l = Wire.read(); v[i] = ((uint16_t)Wire.read() << 8) | l; }',
        '  if (ch == \'C\') return v[0];',
        '  if (v[0] == 0) return 0;',
        '  uint16_t raw = (ch == \'R\') ? v[1] : ((ch == \'G\') ? v[2] : v[3]);',
        '  return constrain((int)((uint32_t)raw * 255 / v[0]), 0, 255);',
        '}',
      ].join('\n'),
    );
    return [`readTCS34725('${ch}')`, ORDER_ATOMIC];
  };

  // 12. APDS-9960 Proximity
  gen.forBlock['esp32_apds9960_prox'] = () => {
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('apds_init', 'Wire.beginTransmission(0x39); Wire.write(0x80); Wire.write(0x05); Wire.endTransmission();');
    gen.addGlobal(
      'helper_apds',
      'int readAPDSProx() { Wire.beginTransmission(0x39); Wire.write(0x9C); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x39, (uint8_t)1); return Wire.available() ? Wire.read() : 0; }',
    );
    return ['readAPDSProx()', ORDER_ATOMIC];
  };

  // 13. VL53L0X Laser Distance
  gen.forBlock['esp32_vl53l0x_read'] = () => {
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('vl53', '#include <Adafruit_VL53L0X.h>');
    gen.addGlobal('vl53_obj', 'Adafruit_VL53L0X lox;\nint readVL53L0X() { VL53L0X_RangingMeasurementData_t m; lox.rangingTest(&m, false); return m.RangeStatus != 4 ? m.RangeMilliMeter : -1; }');
    gen.addSetup('vl53_init', 'lox.begin();');
    return ['readVL53L0X()', ORDER_ATOMIC];
  };

  // 14. Sharp IR Distance
  gen.forBlock['esp32_sharp_ir_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addInclude('math', '#include <math.h>');
    return [`(29.988 * pow(max(0.1, analogRead(${pin}) * 5.0 / 1023.0), -1.173))`, ORDER_MULTIPLICATIVE];
  };

  // 15. Microwave Radar RCWL-0516
  gen.forBlock['esp32_radar_motion'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`(digitalRead(${pin}) == HIGH)`, ORDER_RELATIONAL];
  };

  // 16. HX711 Loadcell
  gen.forBlock['esp32_hx711_read'] = (block) => {
    const dt = block.getFieldValue('DT');
    const sck = block.getFieldValue('SCK');
    gen.addSetup(`pin_in_${dt}`, `pinMode(${dt}, INPUT);`);
    gen.addSetup(`pin_out_${sck}`, `pinMode(${sck}, OUTPUT); digitalWrite(${sck}, LOW);`);
    gen.addGlobal(
      'helper_hx711',
      [
        'long readHX711(int dt, int sck) {',
        '  unsigned long t0 = millis(); while (digitalRead(dt) == HIGH && millis() - t0 < 200) {}',
        '  long v = 0;',
        '  for (int i = 0; i < 24; i++) { digitalWrite(sck, HIGH); v = (v << 1) | digitalRead(dt); digitalWrite(sck, LOW); }',
        '  digitalWrite(sck, HIGH); digitalWrite(sck, LOW);',
        '  return (v & 0x800000) ? (v | 0xFF000000) : v;',
        '}',
      ].join('\n'),
    );
    return [`readHX711(${dt}, ${sck})`, ORDER_ATOMIC];
  };

  // 17. FSR402 Force Sensor
  gen.forBlock['esp32_fsr_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  // 18. KY-040 Rotary Encoder
  gen.forBlock['esp32_encoder_read'] = (block) => {
    const clk = block.getFieldValue('CLK');
    const dt = block.getFieldValue('DT');
    gen.addSetup(`pin_pu_${clk}`, `pinMode(${clk}, INPUT_PULLUP);`);
    gen.addSetup(`pin_pu_${dt}`, `pinMode(${dt}, INPUT_PULLUP);`);
    gen.addGlobal(
      `helper_enc_${clk}_${dt}`,
      `int _encLast_${clk} = HIGH;\nint readEncoder_${clk}_${dt}() { int c = digitalRead(${clk}); int step = 0; if (c != _encLast_${clk} && c == LOW) step = (digitalRead(${dt}) != c) ? 1 : -1; _encLast_${clk} = c; return step; }`,
    );
    return [`readEncoder_${clk}_${dt}()`, ORDER_ATOMIC];
  };

  // 19. CCS811 eCO2 / TVOC
  gen.forBlock['esp32_ccs811_read'] = (block) => {
    const addr = block.getFieldValue('ADDR');
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup(`ccs_${addr}`, `Wire.beginTransmission(${addr}); Wire.write(0xF4); Wire.endTransmission(); Wire.beginTransmission(${addr}); Wire.write(0x01); Wire.write(0x10); Wire.endTransmission();`);
    gen.addGlobal(
      'helper_ccs811',
      'uint16_t readCCS811(uint8_t addr, bool co2) { Wire.beginTransmission(addr); Wire.write(0x02); Wire.endTransmission(false); Wire.requestFrom(addr, (uint8_t)4); uint8_t d[4]; for (int i = 0; i < 4; i++) d[i] = Wire.read(); return co2 ? (((uint16_t)d[0] << 8) | d[1]) : (((uint16_t)d[2] << 8) | d[3]); }',
    );
    return [`readCCS811(${addr}, ${metric === 'CO2' ? 'true' : 'false'})`, ORDER_ATOMIC];
  };

  // 20. Sharp PM2.5 Optical Dust
  gen.forBlock['esp32_dust_pm25_read'] = (block) => {
    const ledPin = block.getFieldValue('LED_PIN');
    const adcPin = block.getFieldValue('ADC_PIN');
    gen.addSetup(`pin_out_${ledPin}`, `pinMode(${ledPin}, OUTPUT); digitalWrite(${ledPin}, HIGH);`);
    gen.addGlobal(
      'helper_pm25',
      [
        'float readSharpPM25(int ledPin, int adcPin) {',
        '  digitalWrite(ledPin, LOW); delayMicroseconds(280);',
        '  int raw = analogRead(adcPin);',
        '  delayMicroseconds(40); digitalWrite(ledPin, HIGH);',
        '  float v = raw * 5.0 / 1023.0;',
        '  return max(0.0, (v - 0.6) * 170.0);',
        '}',
      ].join('\n'),
    );
    return [`readSharpPM25(${ledPin}, ${adcPin})`, ORDER_ATOMIC];
  };

  // 21. ADXL345 Accelerometer
  gen.forBlock['esp32_adxl345_read'] = (block) => {
    const axis = block.getFieldValue('AXIS');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('adxl_init', 'Wire.beginTransmission(0x53); Wire.write(0x2D); Wire.write(0x08); Wire.endTransmission();');
    gen.addGlobal(
      'helper_adxl',
      'float readADXL345(char ax) { Wire.beginTransmission(0x53); Wire.write(0x32); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x53, (uint8_t)6); int16_t v[3]; for (int i = 0; i < 3; i++) { uint8_t l = Wire.read(); v[i] = (Wire.read() << 8) | l; } int16_t r = (ax == \'X\') ? v[0] : ((ax == \'Y\') ? v[1] : v[2]); return r * 0.0039; }',
    );
    return [`readADXL345('${axis}')`, ORDER_ATOMIC];
  };

  // 22. QMC5883L Compass
  gen.forBlock['esp32_qmc5883_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('math', '#include <math.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('qmc_init', 'Wire.beginTransmission(0x0D); Wire.write(0x0B); Wire.write(0x01); Wire.endTransmission(); Wire.beginTransmission(0x0D); Wire.write(0x09); Wire.write(0x1D); Wire.endTransmission();');
    gen.addGlobal(
      'helper_qmc',
      'float readQMC5883(char m) { Wire.beginTransmission(0x0D); Wire.write(0x00); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x0D, (uint8_t)6); int16_t v[3]; for (int i = 0; i < 3; i++) { uint8_t l = Wire.read(); v[i] = (Wire.read() << 8) | l; } if (m == \'X\') return v[0]; if (m == \'Y\') return v[1]; if (m == \'Z\') return v[2]; float d = atan2(v[1], v[0]) * 180.0 / PI; return d < 0 ? d + 360.0 : d; }',
    );
    return [`readQMC5883('${metric[0]}')`, ORDER_ATOMIC];
  };

  // 23. NEO-6M GPS
  gen.forBlock['esp32_gps_read'] = (block) => {
    const rx = block.getFieldValue('RX');
    const tx = block.getFieldValue('TX');
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('softserial', '#include <SoftwareSerial.h>');
    gen.addInclude('tinygps', '#include <TinyGPSPlus.h>');
    gen.addGlobal('gps_obj', `SoftwareSerial gpsSerial(${rx}, ${tx});\nTinyGPSPlus gps;\nfloat readGPS(char m) { while (gpsSerial.available()) gps.encode(gpsSerial.read()); if (m == 'A') return gps.location.lat(); if (m == 'O') return gps.location.lng(); return gps.speed.kmph(); }`);
    gen.addSetup('gps_init', 'gpsSerial.begin(9600);');
    const codeChar = metric === 'LAT' ? 'A' : metric === 'LON' ? 'O' : 'S';
    return [`readGPS('${codeChar}')`, ORDER_ATOMIC];
  };

  // 24. INA219 DC Power
  gen.forBlock['esp32_ina219_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addGlobal(
      'helper_ina219',
      'float readINA219(char m) { Wire.beginTransmission(0x40); Wire.write(0x01); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x40, (uint8_t)2); int16_t s = (Wire.read() << 8) | Wire.read(); Wire.beginTransmission(0x40); Wire.write(0x02); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x40, (uint8_t)2); uint16_t b = (Wire.read() << 8) | Wire.read(); float bv = (b >> 3) * 0.004; float ma = (s * 0.01) / 0.1; if (m == \'V\') return bv; if (m == \'C\') return ma; return bv * ma; }',
    );
    return [`readINA219('${metric[0]}')`, ORDER_ATOMIC];
  };

  // 25. ACS712 Current
  gen.forBlock['esp32_acs712_read'] = (block) => {
    const sens = block.getFieldValue('SENS');
    const pin = block.getFieldValue('PIN');
    return [`(((analogRead(${pin}) * 5000.0 / 1023.0) - 2500.0) / ${sens}.0)`, ORDER_MULTIPLICATIVE];
  };

  // 26. DC Voltage 0-25V
  gen.forBlock['esp32_voltage_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`((analogRead(${pin}) * 5.0 / 1023.0) * 5.0)`, ORDER_MULTIPLICATIVE];
  };

  // 27. MAX30102 PPG Heart/SpO2
  gen.forBlock['esp32_max30102_read'] = (block) => {
    const ch = block.getFieldValue('CH');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('max30102_init', 'Wire.beginTransmission(0x57); Wire.write(0x09); Wire.write(0x03); Wire.endTransmission(); Wire.beginTransmission(0x57); Wire.write(0x0C); Wire.write(0x24); Wire.endTransmission(); Wire.beginTransmission(0x57); Wire.write(0x0D); Wire.write(0x24); Wire.endTransmission();');
    gen.addGlobal(
      'helper_max30102',
      'uint32_t readMAX30102(bool ir) { Wire.beginTransmission(0x57); Wire.write(0x07); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x57, (uint8_t)6); uint32_t r = (((uint32_t)Wire.read() << 16) | ((uint32_t)Wire.read() << 8) | Wire.read()) & 0x3FFFF; uint32_t i = (((uint32_t)Wire.read() << 16) | ((uint32_t)Wire.read() << 8) | Wire.read()) & 0x3FFFF; return ir ? i : r; }',
    );
    return [`readMAX30102(${ch === 'IR' ? 'true' : 'false'})`, ORDER_ATOMIC];
  };

  // 28. VS1838B IR Receiver
  gen.forBlock['esp32_ir_recv_active'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };
}
