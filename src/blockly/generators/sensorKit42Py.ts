import { Order, pythonGenerator } from 'blockly/python';
import { formatMicroPythonPin, getActiveBoard } from '../../boards';

function addDef(name: string, code: string): void {
  const defs = (pythonGenerator as unknown as { definitions_: Record<string, string> }).definitions_;
  if (defs && !defs[name]) {
    defs[name] = code;
  }
}

function ensureI2c(): void {
  const board = getActiveBoard();
  addDef('import_pin', 'from machine import Pin');
  addDef('import_softi2c', 'from machine import SoftI2C');
  addDef(
    'i2c_default',
    `_i2c = SoftI2C(scl=Pin(${formatMicroPythonPin(board.defaultI2c.scl)}), sda=Pin(${formatMicroPythonPin(board.defaultI2c.sda)}), freq=100000)`,
  );
}

function ensureAdcReader(pin: string): { readExpr: string; maxVal: number } {
  const board = getActiveBoard();
  addDef('import_adc', 'from machine import ADC');
  if (board.adcStyle === 'esp8266') {
    addDef('adc_0', '_adc_0 = ADC(0)');
    return { readExpr: '_adc_0.read()', maxVal: 1023 };
  }
  addDef('import_pin', 'from machine import Pin');
  const pinArg = formatMicroPythonPin(pin);
  if (board.adcStyle === 'rp2' || board.adcStyle === 'stm32') {
    addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))`);
    return { readExpr: `_adc_${pin}.read_u16()`, maxVal: 65535 };
  }
  addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))\n_adc_${pin}.atten(ADC.ATTN_11DB)`);
  return { readExpr: `_adc_${pin}.read()`, maxVal: 4095 };
}

function ensurePwmHelper(): void {
  addDef('import_pin', 'from machine import Pin');
  addDef('import_pwm', 'from machine import PWM');
  addDef(
    'helper_pwm',
    [
      'def _set_pwm_percent(pwm_obj, percent):',
      '  p = max(0, min(100, float(percent)))',
      '  pwm_obj.duty_u16(int(p * 65535 / 100))',
    ].join('\n'),
  );
}

export function registerSensorKit42MicroPython(): void {
  // =========================================================================
  // 1. Environment & Gas (MQ-2, MQ-3, Steam, Analog Flame)
  // =========================================================================
  pythonGenerator.forBlock['esp32_mq2_gas_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_mq3_alcohol_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_steam_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_flame_analog_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  // =========================================================================
  // 2. Motion, Distance & Force (Obstacle, Line Tracking, Photo Interrupter, Tilt, Collision)
  // =========================================================================
  pythonGenerator.forBlock['esp32_obstacle_avoidance'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_line_tracking'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const target = block.getFieldValue('TARGET');
    addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
    // TCRT5000 outputs HIGH (1) on black non-reflective line, LOW (0) on white reflective surface
    return [`(_pin_in_${pin}.value() == ${target === 'BLACK' ? 1 : 0})`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_photo_interrupter'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
    return [`(_pin_in_${pin}.value() == 1)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_tilt_sensor'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_collision_sensor'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // =========================================================================
  // 3. Magnetic, Sound & Identification (Hall, Reed, RFID 13.56MHz, IR Code, DS1307 RTC)
  // =========================================================================
  pythonGenerator.forBlock['esp32_hall_sensor'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_reed_switch'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  const ensureRfidDriver = (bus: string, csPin: string): string => {
    addDef('import_time', 'import time');
    if (bus === 'I2C') {
      ensureI2c();
      addDef(
        'helper_rfid_i2c',
        [
          '_rfid_i2c_ready = False',
          'def _rfid_i2c_w(reg, val): _i2c.writeto(0x28, bytearray([reg, val]))',
          'def _rfid_i2c_r(reg):',
          '  _i2c.writeto(0x28, bytearray([reg]))',
          '  return _i2c.readfrom(0x28, 1)[0]',
          'def _rfid_read_uid_i2c():',
          '  global _rfid_i2c_ready',
          '  try:',
          '    if not _rfid_i2c_ready:',
          '      _rfid_i2c_w(0x01, 0x0F); time.sleep_ms(10)',
          '      _rfid_i2c_w(0x2A, 0x8D); _rfid_i2c_w(0x2B, 0x3E); _rfid_i2c_w(0x2D, 30); _rfid_i2c_w(0x2C, 0)',
          '      _rfid_i2c_w(0x15, 0x40); _rfid_i2c_w(0x11, 0x3D)',
          '      _rfid_i2c_w(0x14, _rfid_i2c_r(0x14) | 0x03)',
          '      _rfid_i2c_ready = True',
          '    def _xcv(cmd, data):',
          '      _rfid_i2c_w(0x02, 0x77 | 0x80); _rfid_i2c_w(0x04, 0x7F); _rfid_i2c_w(0x0A, 0x80); _rfid_i2c_w(0x01, 0x00)',
          '      for b in data: _rfid_i2c_w(0x09, b)',
          '      _rfid_i2c_w(0x01, cmd)',
          '      if cmd == 0x0C: _rfid_i2c_w(0x0D, _rfid_i2c_r(0x0D) | 0x80)',
          '      for _ in range(40):',
          '        n = _rfid_i2c_r(0x04)',
          '        if n & 0x31: break',
          '        time.sleep_ms(1)',
          '      _rfid_i2c_w(0x0D, _rfid_i2c_r(0x0D) & ~0x80)',
          '      if (_rfid_i2c_r(0x06) & 0x1B) != 0: return None',
          '      cnt = _rfid_i2c_r(0x0A)',
          '      return [_rfid_i2c_r(0x09) for _ in range(cnt)]',
          '    _rfid_i2c_w(0x0D, 0x07)',
          '    if not _xcv(0x0C, [0x26]): return ""',
          '    _rfid_i2c_w(0x0D, 0x00)',
          '    uid = _xcv(0x0C, [0x93, 0x20])',
          '    if not uid or len(uid) < 5: return ""',
          '    return "".join("{:02X}".format(b) for b in uid[:4])',
          '  except Exception:',
          '    return ""',
        ].join('\n'),
      );
      return '_rfid_read_uid_i2c()';
    }

    addDef('import_pin', 'from machine import Pin');
    addDef('import_spi', 'from machine import SoftSPI');
    const board = getActiveBoard();
    const sck = formatMicroPythonPin(board.group === 'arduino' ? '13' : board.group === 'rp2' ? '18' : '18');
    const mosi = formatMicroPythonPin(board.group === 'arduino' ? '11' : board.group === 'rp2' ? '19' : '23');
    const miso = formatMicroPythonPin(board.group === 'arduino' ? '12' : board.group === 'rp2' ? '16' : '19');
    const csArg = formatMicroPythonPin(csPin);
    addDef('rfid_spi_bus', `_rfid_spi = SoftSPI(baudrate=1000000, polarity=0, phase=0, sck=Pin(${sck}), mosi=Pin(${mosi}), miso=Pin(${miso}))`);
    addDef(`rfid_cs_${csPin}`, `_rfid_cs_${csPin} = Pin(${csArg}, Pin.OUT, value=1)`);
    addDef(
      'helper_rfid_spi',
      [
        '_rfid_spi_init = set()',
        'def _rfid_spi_w(cs, reg, val):',
        '  cs.value(0); _rfid_spi.write(bytearray([(reg << 1) & 0x7E, val])); cs.value(1)',
        'def _rfid_spi_r(cs, reg):',
        '  cs.value(0); _rfid_spi.write(bytearray([((reg << 1) & 0x7E) | 0x80])); v = _rfid_spi.read(1)[0]; cs.value(1); return v',
        'def _rfid_read_uid_spi(cs, key):',
        '  try:',
        '    if key not in _rfid_spi_init:',
        '      _rfid_spi_w(cs, 0x01, 0x0F); time.sleep_ms(10)',
        '      _rfid_spi_w(cs, 0x2A, 0x8D); _rfid_spi_w(cs, 0x2B, 0x3E); _rfid_spi_w(cs, 0x2D, 30); _rfid_spi_w(cs, 0x2C, 0)',
        '      _rfid_spi_w(cs, 0x15, 0x40); _rfid_spi_w(cs, 0x11, 0x3D)',
        '      _rfid_spi_w(cs, 0x14, _rfid_spi_r(cs, 0x14) | 0x03)',
        '      _rfid_spi_init.add(key)',
        '    def _xcv(cmd, data):',
        '      _rfid_spi_w(cs, 0x02, 0xF7); _rfid_spi_w(cs, 0x04, 0x7F); _rfid_spi_w(cs, 0x0A, 0x80); _rfid_spi_w(cs, 0x01, 0x00)',
        '      for b in data: _rfid_spi_w(cs, 0x09, b)',
        '      _rfid_spi_w(cs, 0x01, cmd)',
        '      if cmd == 0x0C: _rfid_spi_w(cs, 0x0D, _rfid_spi_r(cs, 0x0D) | 0x80)',
        '      for _ in range(40):',
        '        if _rfid_spi_r(cs, 0x04) & 0x31: break',
        '        time.sleep_ms(1)',
        '      _rfid_spi_w(cs, 0x0D, _rfid_spi_r(cs, 0x0D) & ~0x80)',
        '      if (_rfid_spi_r(cs, 0x06) & 0x1B) != 0: return None',
        '      return [_rfid_spi_r(cs, 0x09) for _ in range(_rfid_spi_r(cs, 0x0A))]',
        '    _rfid_spi_w(cs, 0x0D, 0x07)',
        '    if not _xcv(0x0C, [0x26]): return ""',
        '    _rfid_spi_w(cs, 0x0D, 0x00)',
        '    uid = _xcv(0x0C, [0x93, 0x20])',
        '    if not uid or len(uid) < 5: return ""',
        '    return "".join("{:02X}".format(b) for b in uid[:4])',
        '  except Exception:',
        '    return ""',
      ].join('\n'),
    );
    return `_rfid_read_uid_spi(_rfid_cs_${csPin}, "${csPin}")`;
  };

  pythonGenerator.forBlock['esp32_rfid_card_present'] = (block) => {
    const bus = block.getFieldValue('BUS');
    const cs = block.getFieldValue('CS');
    const expr = ensureRfidDriver(bus, cs);
    return [`(len(${expr}) > 0)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_rfid_read_uid'] = (block) => {
    const bus = block.getFieldValue('BUS');
    const cs = block.getFieldValue('CS');
    const expr = ensureRfidDriver(bus, cs);
    return [expr, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_ir_recv_code'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time_pulse', 'from machine import time_pulse_us');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    addDef(
      'helper_ir_nec',
      [
        'def _read_ir_nec(pin_obj):',
        '  lead = time_pulse_us(pin_obj, 0, 120000)',
        '  if lead < 7500 or lead > 10500: return -1',
        '  space = time_pulse_us(pin_obj, 1, 8000)',
        '  if space < 3500: return -1',
        '  val = 0',
        '  for i in range(32):',
        '    if time_pulse_us(pin_obj, 0, 2000) < 0: return -1',
        '    hi = time_pulse_us(pin_obj, 1, 3000)',
        '    if hi < 0: return -1',
        '    if hi > 1100: val |= (1 << i)',
        '  return (val >> 16) & 0xFF',
      ].join('\n'),
    );
    return [`_read_ir_nec(_pin_pu_${pin})`, Order.FUNCTION_CALL];
  };

  const ensureDs1307Helper = () => {
    ensureI2c();
    addDef(
      'helper_ds1307',
      [
        'def _bcd2dec(b): return ((b >> 4) * 10) + (b & 0x0F)',
        'def _dec2bcd(d): return ((int(d) // 10) << 4) | (int(d) % 10)',
        'def _ds1307_set(yr, mo, dy, hr, mn, sc):',
        '  y2 = int(yr) % 100',
        '  _i2c.writeto(0x68, bytearray([0x00, _dec2bcd(sc) & 0x7F, _dec2bcd(mn), _dec2bcd(hr), 1, _dec2bcd(dy), _dec2bcd(mo), _dec2bcd(y2)]))',
        'def _ds1307_read(field):',
        '  _i2c.writeto(0x68, b"\\x00")',
        '  d = _i2c.readfrom(0x68, 7)',
        '  if field == "SEC": return _bcd2dec(d[0] & 0x7F)',
        '  if field == "MIN": return _bcd2dec(d[1] & 0x7F)',
        '  if field == "HOUR": return _bcd2dec(d[2] & 0x3F)',
        '  if field == "DAY": return _bcd2dec(d[4] & 0x3F)',
        '  if field == "MONTH": return _bcd2dec(d[5] & 0x1F)',
        '  return 2000 + _bcd2dec(d[6])',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_ds1307_set'] = (block, generator) => {
    ensureDs1307Helper();
    const yr = generator.valueToCode(block, 'YEAR', Order.NONE) || '2026';
    const mo = generator.valueToCode(block, 'MONTH', Order.NONE) || '1';
    const dy = generator.valueToCode(block, 'DAY', Order.NONE) || '1';
    const hr = generator.valueToCode(block, 'HOUR', Order.NONE) || '12';
    const mn = generator.valueToCode(block, 'MIN', Order.NONE) || '0';
    const sc = generator.valueToCode(block, 'SEC', Order.NONE) || '0';
    return `_ds1307_set(${yr}, ${mo}, ${dy}, ${hr}, ${mn}, ${sc})\n`;
  };

  pythonGenerator.forBlock['esp32_ds1307_read'] = (block) => {
    ensureDs1307Helper();
    const field = block.getFieldValue('FIELD');
    return [`_ds1307_read("${field}")`, Order.FUNCTION_CALL];
  };

  // =========================================================================
  // 4. Communication & Input (5-CH AD Button, Potentiometer, Encoder SW, Joystick)
  // =========================================================================
  const ensureAdButtonHelper = () => {
    addDef(
      'helper_ad_btn_5ch',
      [
        'def _read_ad_btn_5ch(raw, max_val):',
        '  r = raw / float(max_val)',
        '  if r < 0.08: return 1',
        '  if r < 0.22: return 2',
        '  if r < 0.42: return 3',
        '  if r < 0.65: return 4',
        '  if r < 0.88: return 5',
        '  return 0',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_ad_button_5ch'] = (block) => {
    ensureAdButtonHelper();
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    return [`_read_ad_btn_5ch(${readExpr}, ${maxVal})`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_ad_button_is_pressed'] = (block) => {
    ensureAdButtonHelper();
    const pin = block.getFieldValue('PIN');
    const key = block.getFieldValue('KEY');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    return [`(_read_ad_btn_5ch(${readExpr}, ${maxVal}) == ${key})`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_potentiometer_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    if (mode === 'RAW') {
      return [readExpr, Order.FUNCTION_CALL];
    }
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_encoder_sw_pressed'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_joystick_axis_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal } = ensureAdcReader(pin);
    const half = Math.floor(maxVal / 2);
    return [`max(-100, min(100, int((${readExpr} - ${half}) * 100 / ${half})))`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_joystick_sw_pressed'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // =========================================================================
  // 5. Display, Light & Audio (Output)
  // =========================================================================
  pythonGenerator.forBlock['esp32_led_module'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE');
    addDef(`pin_out_${pin}`, `_pin_out_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.OUT)`);
    return `_pin_out_${pin}.value(${state})\n`;
  };

  pythonGenerator.forBlock['esp32_led_brightness'] = (block, generator) => {
    ensurePwmHelper();
    const pin = block.getFieldValue('PIN');
    const brightness = generator.valueToCode(block, 'BRIGHTNESS', Order.NONE) || '100';
    addDef(`pwm_${pin}`, `_pwm_${pin} = PWM(Pin(${formatMicroPythonPin(pin)}), freq=1000)`);
    return `_set_pwm_percent(_pwm_${pin}, ${brightness})\n`;
  };

  pythonGenerator.forBlock['esp32_rgb_led_module'] = (block, generator) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    addDef(
      'helper_rgb_u8',
      'def _set_rgb_u8(p_r, p_g, p_b, r, g, b):\n  p_r.duty_u16(int(max(0, min(255, int(r))) * 257))\n  p_g.duty_u16(int(max(0, min(255, int(g))) * 257))\n  p_b.duty_u16(int(max(0, min(255, int(b))) * 257))',
    );
    const rPin = block.getFieldValue('R_PIN');
    const gPin = block.getFieldValue('G_PIN');
    const bPin = block.getFieldValue('B_PIN');
    const r = generator.valueToCode(block, 'R', Order.NONE) || '255';
    const g = generator.valueToCode(block, 'G', Order.NONE) || '0';
    const b = generator.valueToCode(block, 'B', Order.NONE) || '0';
    addDef(`pwm_${rPin}`, `_pwm_${rPin} = PWM(Pin(${formatMicroPythonPin(rPin)}), freq=1000)`);
    addDef(`pwm_${gPin}`, `_pwm_${gPin} = PWM(Pin(${formatMicroPythonPin(gPin)}), freq=1000)`);
    addDef(`pwm_${bPin}`, `_pwm_${bPin} = PWM(Pin(${formatMicroPythonPin(bPin)}), freq=1000)`);
    return `_set_rgb_u8(_pwm_${rPin}, _pwm_${gPin}, _pwm_${bPin}, ${r}, ${g}, ${b})\n`;
  };

  const ensureNeoPixelHelper = () => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_neopixel', 'import neopixel');
    addDef(
      'helper_sk6812',
      [
        '_np_strips = {}',
        'def _get_sk6812(pin_id, count):',
        '  n = max(1, int(count))',
        '  key = (pin_id, n)',
        '  if key not in _np_strips:',
        '    _np_strips[key] = neopixel.NeoPixel(Pin(pin_id, Pin.OUT), n)',
        '  return _np_strips[key]',
        'def _sk6812_set(pin_id, count, idx, r, g, b):',
        '  np = _get_sk6812(pin_id, count)',
        '  i = int(idx)',
        '  if 0 <= i < len(np):',
        '    np[i] = (max(0, min(255, int(r))), max(0, min(255, int(g))), max(0, min(255, int(b))))',
        '    np.write()',
        'def _sk6812_fill(pin_id, count, r, g, b):',
        '  np = _get_sk6812(pin_id, count)',
        '  np.fill((max(0, min(255, int(r))), max(0, min(255, int(g))), max(0, min(255, int(b)))))',
        '  np.write()',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_sk6812_set_pixel'] = (block, generator) => {
    ensureNeoPixelHelper();
    const pin = formatMicroPythonPin(block.getFieldValue('PIN'));
    const count = generator.valueToCode(block, 'COUNT', Order.NONE) || '4';
    const idx = generator.valueToCode(block, 'INDEX', Order.NONE) || '0';
    const r = generator.valueToCode(block, 'R', Order.NONE) || '0';
    const g = generator.valueToCode(block, 'G', Order.NONE) || '180';
    const b = generator.valueToCode(block, 'B', Order.NONE) || '160';
    return `_sk6812_set(${pin}, ${count}, ${idx}, ${r}, ${g}, ${b})\n`;
  };

  pythonGenerator.forBlock['esp32_sk6812_fill'] = (block, generator) => {
    ensureNeoPixelHelper();
    const pin = formatMicroPythonPin(block.getFieldValue('PIN'));
    const count = generator.valueToCode(block, 'COUNT', Order.NONE) || '4';
    const r = generator.valueToCode(block, 'R', Order.NONE) || '0';
    const g = generator.valueToCode(block, 'G', Order.NONE) || '180';
    const b = generator.valueToCode(block, 'B', Order.NONE) || '160';
    return `_sk6812_fill(${pin}, ${count}, ${r}, ${g}, ${b})\n`;
  };

  pythonGenerator.forBlock['esp32_traffic_lights'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const rPin = block.getFieldValue('R_PIN');
    const yPin = block.getFieldValue('Y_PIN');
    const gPin = block.getFieldValue('G_PIN');
    const state = block.getFieldValue('STATE');
    addDef(`pin_out_${rPin}`, `_pin_out_${rPin} = Pin(${formatMicroPythonPin(rPin)}, Pin.OUT)`);
    addDef(`pin_out_${yPin}`, `_pin_out_${yPin} = Pin(${formatMicroPythonPin(yPin)}, Pin.OUT)`);
    addDef(`pin_out_${gPin}`, `_pin_out_${gPin} = Pin(${formatMicroPythonPin(gPin)}, Pin.OUT)`);
    const rv = state === 'RED' || state === 'ALL' ? 1 : 0;
    const yv = state === 'YELLOW' || state === 'ALL' ? 1 : 0;
    const gv = state === 'GREEN' || state === 'ALL' ? 1 : 0;
    return `_pin_out_${rPin}.value(${rv}); _pin_out_${yPin}.value(${yv}); _pin_out_${gPin}.value(${gv})\n`;
  };

  pythonGenerator.forBlock['esp32_laser_module'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE');
    addDef(`pin_out_${pin}`, `_pin_out_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.OUT)`);
    return `_pin_out_${pin}.value(${state})\n`;
  };

  const ensureHt16k33Helper = () => {
    ensureI2c();
    addDef(
      'helper_ht16k33',
      [
        '_HT16K33_ICONS = {',
        '  "HEART": [0x00, 0x66, 0xFF, 0xFF, 0xFF, 0x7E, 0x3C, 0x18],',
        '  "SMILE": [0x3C, 0x42, 0xA5, 0x81, 0xA5, 0x99, 0x42, 0x3C],',
        '  "SAD":   [0x3C, 0x42, 0xA5, 0x81, 0x99, 0xA5, 0x42, 0x3C],',
        '  "ARROW": [0x18, 0x3C, 0x7E, 0xDB, 0x18, 0x18, 0x18, 0x18],',
        '  "CHECK": [0x00, 0x01, 0x03, 0x86, 0xCC, 0x78, 0x30, 0x00],',
        '  "CROSS": [0x81, 0x42, 0x24, 0x18, 0x18, 0x24, 0x42, 0x81],',
        '  "FULL":  [0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF],',
        '  "CLEAR": [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],',
        '}',
        '_ht16_ready = False',
        'def _ht16k33_show(name):',
        '  global _ht16_ready',
        '  if not _ht16_ready:',
        '    _i2c.writeto(0x70, b"\\x21"); _i2c.writeto(0x70, b"\\x81"); _i2c.writeto(0x70, b"\\xEF")',
        '    _ht16_ready = True',
        '  rows = _HT16K33_ICONS.get(name, _HT16K33_ICONS["CLEAR"])',
        '  buf = bytearray(17)',
        '  for i, b in enumerate(rows):',
        '    buf[1 + i * 2] = ((b >> 1) | ((b & 1) << 7)) & 0xFF',
        '  _i2c.writeto(0x70, buf)',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_ht16k33_icon'] = (block) => {
    ensureHt16k33Helper();
    const icon = block.getFieldValue('ICON');
    return `_ht16k33_show("${icon}")\n`;
  };

  pythonGenerator.forBlock['esp32_ht16k33_clear'] = () => {
    ensureHt16k33Helper();
    return '_ht16k33_show("CLEAR")\n';
  };

  const ensureTm1650Helper = () => {
    ensureI2c();
    addDef(
      'helper_tm1650',
      [
        '_TM1650_SEG = {"0":0x3F,"1":0x06,"2":0x5B,"3":0x4F,"4":0x66,"5":0x6D,"6":0x7D,"7":0x07,"8":0x7F,"9":0x6F,"-":0x40," ":0x00}',
        'def _tm1650_show(val):',
        '  _i2c.writeto(0x24, b"\\x31")',
        '  s = "" if val is None else "{:>4}".format(str(max(-999, min(9999, int(round(float(val)))))))[-4:]',
        '  s = s.rjust(4, " ")',
        '  for i, addr in enumerate((0x34, 0x35, 0x36, 0x37)):',
        '    _i2c.writeto(addr, bytearray([_TM1650_SEG.get(s[i], 0x00)]))',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_tm1650_number'] = (block, generator) => {
    ensureTm1650Helper();
    const num = generator.valueToCode(block, 'NUM', Order.NONE) || '0';
    return `_tm1650_show(${num})\n`;
  };

  pythonGenerator.forBlock['esp32_tm1650_clear'] = () => {
    ensureTm1650Helper();
    return '_tm1650_show(None)\n';
  };

  const ensureLcd128x32Driver = () => {
    ensureI2c();
    addDef('import_framebuf', 'import framebuf');
    addDef(
      'helper_lcd128x32',
      [
        'class _LCD128x32:',
        '  def __init__(self, i2c):',
        '    self.i2c = i2c',
        '    devs = i2c.scan()',
        '    self.addr = 0x3F if 0x3F in devs else 0x3C',
        '    self.st7567 = (self.addr == 0x3F)',
        '    self.buf = bytearray(128 * 4)',
        '    self.fb = framebuf.FrameBuffer(self.buf, 128, 32, framebuf.MONO_VLSB)',
        '    init_cmds = (0xE2, 0xA3, 0xA0, 0xC8, 0x2F, 0x21, 0x81, 0x20, 0xAF) if self.st7567 else (0xAE, 0x20, 0x00, 0x40, 0xA1, 0xC8, 0xDA, 0x02, 0x81, 0xCF, 0xA4, 0xA6, 0xD5, 0x80, 0x8D, 0x14, 0xAF)',
        '    for c in init_cmds: self.i2c.writeto(self.addr, bytearray([0x00, c]))',
        '    self.clear()',
        '  def show(self):',
        '    for p in range(4):',
        '      for c in (0xB0 | p, 0x10, 0x00): self.i2c.writeto(self.addr, bytearray([0x00, c]))',
        '      self.i2c.writeto(self.addr, b"\\x40" + self.buf[p * 128:(p + 1) * 128])',
        '  def clear(self):',
        '    self.fb.fill(0); self.show()',
        '  def print_line(self, txt, line, x=0):',
        '    y = max(0, min(3, int(line))) * 8',
        '    self.fb.fill_rect(int(x), y, 128 - int(x), 8, 0)',
        '    self.fb.text(str(txt), int(x), y, 1)',
        '    self.show()',
        '_lcd128_inst = None',
        'def _get_lcd128():',
        '  global _lcd128_inst',
        '  if _lcd128_inst is None: _lcd128_inst = _LCD128x32(_i2c)',
        '  return _lcd128_inst',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_lcd128x32_text'] = (block, generator) => {
    ensureLcd128x32Driver();
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    const line = block.getFieldValue('LINE');
    const x = generator.valueToCode(block, 'X', Order.NONE) || '0';
    return `_get_lcd128().print_line(${text}, ${line}, ${x})\n`;
  };

  pythonGenerator.forBlock['esp32_lcd128x32_clear'] = () => {
    ensureLcd128x32Driver();
    return '_get_lcd128().clear()\n';
  };

  pythonGenerator.forBlock['esp32_active_buzzer'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE');
    addDef(`pin_out_${pin}`, `_pin_out_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.OUT)`);
    return `_pin_out_${pin}.value(${state})\n`;
  };

  pythonGenerator.forBlock['esp32_active_buzzer_beep'] = (block, generator) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    const pin = block.getFieldValue('PIN');
    const ms = generator.valueToCode(block, 'MS', Order.NONE) || '200';
    addDef(`pin_out_${pin}`, `_pin_out_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.OUT)`);
    return `_pin_out_${pin}.value(1); time.sleep_ms(max(0, int(${ms}))); _pin_out_${pin}.value(0)\n`;
  };

  pythonGenerator.forBlock['esp32_amp8002b_tone'] = (block, generator) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    addDef('import_time', 'import time');
    addDef(
      'helper_amp8002b',
      [
        'def _play_8002b(pwm_obj, freq, ms):',
        '  f = int(freq)',
        '  if f > 0:',
        '    pwm_obj.freq(max(20, min(20000, f)))',
        '    pwm_obj.duty_u16(32768)',
        '  else:',
        '    pwm_obj.duty_u16(0)',
        '  time.sleep_ms(max(0, int(ms)))',
        '  pwm_obj.duty_u16(0)',
      ].join('\n'),
    );
    const pin = block.getFieldValue('PIN');
    const freq = generator.valueToCode(block, 'FREQ', Order.NONE) || '523';
    const ms = generator.valueToCode(block, 'MS', Order.NONE) || '250';
    addDef(`amp_${pin}`, `_amp_${pin} = PWM(Pin(${formatMicroPythonPin(pin)}), freq=1000)\n_amp_${pin}.duty_u16(0)`);
    return `_play_8002b(_amp_${pin}, ${freq}, ${ms})\n`;
  };

  pythonGenerator.forBlock['esp32_amp8002b_stop'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    const pin = block.getFieldValue('PIN');
    addDef(`amp_${pin}`, `_amp_${pin} = PWM(Pin(${formatMicroPythonPin(pin)}), freq=1000)\n_amp_${pin}.duty_u16(0)`);
    return `_amp_${pin}.duty_u16(0)\n`;
  };

  // =========================================================================
  // 6. Actuators & Switching (Relay Module, 130 DC Fan Motor)
  // =========================================================================
  pythonGenerator.forBlock['esp32_relay_module'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const state = block.getFieldValue('STATE');
    addDef(`pin_out_${pin}`, `_pin_out_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.OUT)`);
    return `_pin_out_${pin}.value(${state})\n`;
  };

  pythonGenerator.forBlock['esp32_motor130_speed'] = (block, generator) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    addDef(
      'helper_motor130',
      [
        'def _set_motor130(pwm_a, pwm_b, forward, speed_pct):',
        '  duty = int(max(0, min(100, float(speed_pct))) * 65535 / 100)',
        '  if forward:',
        '    pwm_a.duty_u16(duty); pwm_b.duty_u16(0)',
        '  else:',
        '    pwm_a.duty_u16(0); pwm_b.duty_u16(duty)',
      ].join('\n'),
    );
    const ina = block.getFieldValue('INA');
    const inb = block.getFieldValue('INB');
    const dir = block.getFieldValue('DIR');
    const speed = generator.valueToCode(block, 'SPEED', Order.NONE) || '80';
    addDef(`pwm_${ina}`, `_pwm_${ina} = PWM(Pin(${formatMicroPythonPin(ina)}), freq=1000)`);
    addDef(`pwm_${inb}`, `_pwm_${inb} = PWM(Pin(${formatMicroPythonPin(inb)}), freq=1000)`);
    return `_set_motor130(_pwm_${ina}, _pwm_${inb}, ${dir === 'FWD' ? 'True' : 'False'}, ${speed})\n`;
  };

  pythonGenerator.forBlock['esp32_motor130_stop'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    const ina = block.getFieldValue('INA');
    const inb = block.getFieldValue('INB');
    addDef(`pwm_${ina}`, `_pwm_${ina} = PWM(Pin(${formatMicroPythonPin(ina)}), freq=1000)`);
    addDef(`pwm_${inb}`, `_pwm_${inb} = PWM(Pin(${formatMicroPythonPin(inb)}), freq=1000)`);
    return `_pwm_${ina}.duty_u16(0); _pwm_${inb}.duty_u16(0)\n`;
  };
}
