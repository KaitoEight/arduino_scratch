import type { ArduinoKitGenHost } from './sensorKit42Cpp';

const ORDER_ATOMIC = 0;
const ORDER_MULTIPLICATIVE = 2;
const ORDER_RELATIONAL = 4;

export function registerAdvancedSensorArduino(gen: ArduinoKitGenHost): void {
  // =========================================================================
  // 1. Agriculture & Hydroponics
  // =========================================================================
  gen.forBlock['esp32_water_float_switch'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  // =========================================================================
  // 2. Advanced Weather, Dust & Gas
  // =========================================================================
  gen.forBlock['esp32_bmp180_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('bmp085', '#include <Adafruit_BMP085.h>');
    gen.addGlobal('bmp180_obj', 'Adafruit_BMP085 bmp180;');
    gen.addSetup('bmp180_init', 'bmp180.begin();');
    if (metric === 'TEMP') return ['bmp180.readTemperature()', ORDER_ATOMIC];
    if (metric === 'PRESSURE') return ['(bmp180.readPressure() / 100.0)', ORDER_MULTIPLICATIVE];
    return ['bmp180.readAltitude()', ORDER_ATOMIC];
  };

  gen.forBlock['esp32_bme280_read'] = (block) => {
    const addr = block.getFieldValue('ADDR');
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('bme280', '#include <Adafruit_BME280.h>');
    gen.addGlobal('bme280_obj', 'Adafruit_BME280 bme280;');
    gen.addSetup('bme280_init', `bme280.begin(${addr});`);
    if (metric === 'TEMP') return ['bme280.readTemperature()', ORDER_ATOMIC];
    if (metric === 'HUM') return ['bme280.readHumidity()', ORDER_ATOMIC];
    if (metric === 'PRESSURE') return ['(bme280.readPressure() / 100.0)', ORDER_MULTIPLICATIVE];
    return ['bme280.readAltitude(1013.25)', ORDER_ATOMIC];
  };

  gen.forBlock['esp32_mq4_methane_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_mq7_co_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_mq135_air_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_pms5003_read'] = (block) => {
    const rx = block.getFieldValue('RX');
    const tx = block.getFieldValue('TX');
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('softserial', '#include <SoftwareSerial.h>');
    gen.addGlobal(
      'pms5003_obj',
      [
        `SoftwareSerial pmsSerial(${rx}, ${tx});`,
        'uint16_t _pms1 = 0, _pms25 = 0, _pms10 = 0;',
        'uint16_t readPMS5003(int which) {',
        '  while (pmsSerial.available() >= 32) {',
        '    if (pmsSerial.read() == 0x42 && pmsSerial.peek() == 0x4D) {',
        '      uint8_t b[31]; pmsSerial.readBytes(b, 31);',
        '      _pms1  = ((uint16_t)b[9] << 8) | b[10];',
        '      _pms25 = ((uint16_t)b[11] << 8) | b[12];',
        '      _pms10 = ((uint16_t)b[13] << 8) | b[14];',
        '    }',
        '  }',
        '  return which == 1 ? _pms1 : (which == 10 ? _pms10 : _pms25);',
        '}',
      ].join('\n'),
    );
    gen.addSetup('pms_init', 'pmsSerial.begin(9600);');
    const code = metric === 'PM1' ? 1 : metric === 'PM10' ? 10 : 25;
    return [`readPMS5003(${code})`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_raindrop_analog'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`constrain((1023 - analogRead(${pin})) * 100.0 / 1023.0, 0, 100)`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_raindrop_digital'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  // =========================================================================
  // 3. Medical & Biometrics
  // =========================================================================
  gen.forBlock['esp32_pulse_xd58c_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    if (mode === 'RAW') return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
    gen.addGlobal(
      'helper_xd58c',
      [
        'bool _plsAbove = false; unsigned long _plsLast = 0; int _plsBpm = 72;',
        'int readPulseXD58C(int pin) {',
        '  int raw = analogRead(pin); unsigned long now = millis();',
        '  if (raw > 580 && !_plsAbove) {',
        '    _plsAbove = true; unsigned long dt = now - _plsLast;',
        '    if (dt > 300 && dt < 1600) _plsBpm = (int)(60000UL / dt);',
        '    _plsLast = now;',
        '  } else if (raw < 490) { _plsAbove = false; }',
        '  return _plsBpm;',
        '}',
      ].join('\n'),
    );
    return [`readPulseXD58C(${pin})`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_max30100_read'] = (block) => {
    const ch = block.getFieldValue('CH');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('max30100_init', 'Wire.beginTransmission(0x57); Wire.write(0x06); Wire.write(0x03); Wire.endTransmission(); Wire.beginTransmission(0x57); Wire.write(0x07); Wire.write(0x03); Wire.endTransmission(); Wire.beginTransmission(0x57); Wire.write(0x09); Wire.write(0x33); Wire.endTransmission();');
    gen.addGlobal(
      'helper_max30100',
      'uint16_t readMAX30100(bool ir) { Wire.beginTransmission(0x57); Wire.write(0x05); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x57, (uint8_t)4); uint16_t i = ((uint16_t)Wire.read() << 8) | Wire.read(); uint16_t r = ((uint16_t)Wire.read() << 8) | Wire.read(); return ir ? i : r; }',
    );
    return [`readMAX30100(${ch === 'IR' ? 'true' : 'false'})`, ORDER_ATOMIC];
  };

  const ensureArduinoFingerprint = (rx: string, tx: string) => {
    gen.addInclude('softserial', '#include <SoftwareSerial.h>');
    gen.addInclude('fingerprint', '#include <Adafruit_Fingerprint.h>');
    gen.addGlobal(
      'fp_obj',
      [
        `SoftwareSerial fpSerial(${rx}, ${tx});`,
        'Adafruit_Fingerprint finger = Adafruit_Fingerprint(&fpSerial);',
        'int readFingerprintID() {',
        '  if (finger.getImage() != FINGERPRINT_OK) return -1;',
        '  if (finger.image2Tz() != FINGERPRINT_OK) return -1;',
        '  if (finger.fingerFastSearch() != FINGERPRINT_OK) return -1;',
        '  return finger.fingerID;',
        '}',
      ].join('\n'),
    );
    gen.addSetup('fp_init', 'finger.begin(57600);');
  };

  gen.forBlock['esp32_fingerprint_check'] = (block) => {
    ensureArduinoFingerprint(block.getFieldValue('RX'), block.getFieldValue('TX'));
    return ['readFingerprintID()', ORDER_ATOMIC];
  };

  gen.forBlock['esp32_fingerprint_detected'] = (block) => {
    ensureArduinoFingerprint(block.getFieldValue('RX'), block.getFieldValue('TX'));
    return ['(readFingerprintID() >= 0)', ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_emg_muscle_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  gen.forBlock['esp32_mlx90614_read'] = (block) => {
    const target = block.getFieldValue('TARGET');
    const reg = target === 'OBJ' ? '0x07' : '0x06';
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addGlobal(
      'helper_mlx90614',
      'float readMLX90614(uint8_t reg) { Wire.beginTransmission(0x5A); Wire.write(reg); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x5A, (uint8_t)3); uint8_t lo = Wire.read(); uint8_t hi = Wire.read(); Wire.read(); return ((((uint16_t)(hi & 0x7F)) << 8) | lo) * 0.02 - 273.15; }',
    );
    return [`readMLX90614(${reg})`, ORDER_ATOMIC];
  };

  // =========================================================================
  // 4. Robotics, Navigation & Precision
  // =========================================================================
  gen.forBlock['esp32_mpu9250_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('math', '#include <math.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('mpu9250_init', 'Wire.beginTransmission(0x68); Wire.write(0x6B); Wire.write(0x00); Wire.endTransmission(); Wire.beginTransmission(0x68); Wire.write(0x37); Wire.write(0x02); Wire.endTransmission(); Wire.beginTransmission(0x0C); Wire.write(0x0A); Wire.write(0x16); Wire.endTransmission();');
    gen.addGlobal(
      'helper_mpu9250',
      [
        'float readMPU9250(const char* m) {',
        '  if (m[0] == \'M\') {',
        '    Wire.beginTransmission(0x0C); Wire.write(0x03); Wire.endTransmission(false);',
        '    Wire.requestFrom((uint8_t)0x0C, (uint8_t)7);',
        '    int16_t mv[3]; for (int i = 0; i < 3; i++) { uint8_t l = Wire.read(); mv[i] = (Wire.read() << 8) | l; } Wire.read();',
        '    return (m[1] == \'X\' ? mv[0] : (m[1] == \'Y\' ? mv[1] : mv[2])) * 0.15;',
        '  }',
        '  Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false);',
        '  Wire.requestFrom((uint8_t)0x68, (uint8_t)14);',
        '  int16_t v[7]; for (int i = 0; i < 7; i++) v[i] = (Wire.read() << 8) | Wire.read();',
        '  float ax = v[0] / 16384.0, ay = v[1] / 16384.0, az = v[2] / 16384.0;',
        '  if (strcmp(m, "PITCH") == 0) return atan2(-ax, sqrt(ay * ay + az * az)) * 180.0 / PI;',
        '  if (strcmp(m, "ROLL") == 0)  return atan2(ay, az) * 180.0 / PI;',
        '  if (strcmp(m, "AX") == 0) return ax;',
        '  if (strcmp(m, "AY") == 0) return ay;',
        '  if (strcmp(m, "AZ") == 0) return az;',
        '  if (strcmp(m, "GX") == 0) return v[4] / 131.0;',
        '  if (strcmp(m, "GY") == 0) return v[5] / 131.0;',
        '  return v[6] / 131.0;',
        '}',
      ].join('\n'),
    );
    return [`readMPU9250("${metric}")`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_hmc5883l_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    gen.addInclude('wire', '#include <Wire.h>');
    gen.addInclude('math', '#include <math.h>');
    gen.addSetup('wire', 'Wire.begin();');
    gen.addSetup('hmc_init', 'Wire.beginTransmission(0x1E); Wire.write(0x00); Wire.write(0x70); Wire.endTransmission(); Wire.beginTransmission(0x1E); Wire.write(0x01); Wire.write(0xA0); Wire.endTransmission(); Wire.beginTransmission(0x1E); Wire.write(0x02); Wire.write(0x00); Wire.endTransmission();');
    gen.addGlobal(
      'helper_hmc5883l',
      'float readHMC5883L(char m) { Wire.beginTransmission(0x1E); Wire.write(0x03); Wire.endTransmission(false); Wire.requestFrom((uint8_t)0x1E, (uint8_t)6); int16_t x = (Wire.read() << 8) | Wire.read(); int16_t z = (Wire.read() << 8) | Wire.read(); int16_t y = (Wire.read() << 8) | Wire.read(); if (m == \'X\') return x; if (m == \'Y\') return y; if (m == \'Z\') return z; float d = atan2(y, x) * 180.0 / PI; return d < 0 ? d + 360.0 : d; }',
    );
    return [`readHMC5883L('${metric[0]}')`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_tcs3200_read'] = (block) => {
    const s2 = block.getFieldValue('S2');
    const s3 = block.getFieldValue('S3');
    const out = block.getFieldValue('OUT');
    const ch = block.getFieldValue('CHANNEL');
    gen.addSetup(`pin_out_${s2}`, `pinMode(${s2}, OUTPUT);`);
    gen.addSetup(`pin_out_${s3}`, `pinMode(${s3}, OUTPUT);`);
    gen.addSetup(`pin_in_${out}`, `pinMode(${out}, INPUT);`);
    gen.addGlobal(
      'helper_tcs3200',
      'int readTCS3200(int s2, int s3, int out, char ch) { digitalWrite(s2, ch == \'G\' ? HIGH : LOW); digitalWrite(s3, ch == \'R\' ? LOW : HIGH); unsigned long pw = pulseIn(out, LOW, 25000); if (pw == 0) return 0; return constrain((int)(255 - (long)(pw - 20) * 255 / 400), 0, 255); }',
    );
    return [`readTCS3200(${s2}, ${s3}, ${out}, '${ch}')`, ORDER_ATOMIC];
  };

  // =========================================================================
  // 5. Industrial & Power Monitoring
  // =========================================================================
  gen.forBlock['esp32_acs712_ac_read'] = (block) => {
    const sens = block.getFieldValue('SENS');
    const pin = block.getFieldValue('PIN');
    gen.addGlobal(
      'helper_acs712_ac',
      [
        'float readACS712_AC(int pin, float mVperA) {',
        '  int lo = 1023, hi = 0;',
        '  for (int i = 0; i < 80; i++) { int v = analogRead(pin); if (v < lo) lo = v; if (v > hi) hi = v; delayMicroseconds(500); }',
        '  float vpp_mV = (hi - lo) * 5000.0 / 1023.0;',
        '  float arms = (vpp_mV * 0.35355) / mVperA;',
        '  return arms < 0.08 ? 0.0 : arms;',
        '}',
      ].join('\n'),
    );
    return [`readACS712_AC(${pin}, ${sens}.0)`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_zmpt101b_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    gen.addInclude('math', '#include <math.h>');
    gen.addGlobal(
      'helper_zmpt101b',
      [
        'float readZMPT101B(int pin) {',
        '  long sum = 0; int vals[80];',
        '  for (int i = 0; i < 80; i++) { vals[i] = analogRead(pin); sum += vals[i]; delayMicroseconds(500); }',
        '  float mid = sum / 80.0, sq = 0;',
        '  for (int i = 0; i < 80; i++) { float d = vals[i] - mid; sq += d * d; }',
        '  float vrms = (sqrt(sq / 80.0) * 5.0 / 1023.0) * 260.0;',
        '  return vrms < 8.0 ? 0.0 : vrms;',
        '}',
      ].join('\n'),
    );
    return [`readZMPT101B(${pin})`, ORDER_ATOMIC];
  };

  gen.forBlock['esp32_lj12a3_inductive'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const typ = block.getFieldValue('TYPE');
    if (typ === 'PNP') {
      gen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
      return [`(digitalRead(${pin}) == HIGH)`, ORDER_RELATIONAL];
    }
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  gen.forBlock['esp32_ljc18a3_capacitive'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const typ = block.getFieldValue('TYPE');
    if (typ === 'PNP') {
      gen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
      return [`(digitalRead(${pin}) == HIGH)`, ORDER_RELATIONAL];
    }
    gen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };
}
