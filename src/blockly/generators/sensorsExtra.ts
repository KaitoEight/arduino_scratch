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

function ensureAdcReader(pin: string): { readExpr: string; maxVal: number; vRef: number } {
  const board = getActiveBoard();
  addDef('import_adc', 'from machine import ADC');
  if (board.adcStyle === 'esp8266') {
    addDef('adc_0', '_adc_0 = ADC(0)');
    return { readExpr: '_adc_0.read()', maxVal: 1023, vRef: 3.3 };
  }
  addDef('import_pin', 'from machine import Pin');
  const pinArg = formatMicroPythonPin(pin);
  if (board.adcStyle === 'rp2' || board.adcStyle === 'stm32') {
    addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))`);
    return { readExpr: `_adc_${pin}.read_u16()`, maxVal: 65535, vRef: 3.3 };
  }
  addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))\n_adc_${pin}.atten(ADC.ATTN_11DB)`);
  return { readExpr: `_adc_${pin}.read()`, maxVal: 4095, vRef: 3.3 };
}

export function registerExtraMarketSensorGenerators(): void {
  // 1. AHT10 / AHT20 (I2C 0x38)
  pythonGenerator.forBlock['esp32_aht20_read'] = (block) => {
    ensureI2c();
    addDef('import_time', 'import time');
    addDef(
      'helper_aht20',
      [
        'def _read_aht20(metric):',
        '  _i2c.writeto(0x38, b"\\xAC\\x33\\x00")',
        '  time.sleep_ms(80)',
        '  d = _i2c.readfrom(0x38, 6)',
        '  if metric == "HUM":',
        '    h = ((d[1] << 12) | (d[2] << 4) | (d[3] >> 4)) * 100.0 / 1048576.0',
        '    return round(h, 1)',
        '  t = (((d[3] & 0x0F) << 16) | (d[4] << 8) | d[5]) * 200.0 / 1048576.0 - 50.0',
        '  return round(t, 1)',
      ].join('\n'),
    );
    return [`_read_aht20("${block.getFieldValue('METRIC')}")`, Order.FUNCTION_CALL];
  };

  // 2. SHT30 / SHT31 (I2C 0x44 / 0x45)
  pythonGenerator.forBlock['esp32_sht3x_read'] = (block) => {
    ensureI2c();
    addDef('import_time', 'import time');
    addDef(
      'helper_sht3x',
      [
        'def _read_sht3x(addr, metric):',
        '  _i2c.writeto(addr, b"\\x2C\\x06")',
        '  time.sleep_ms(20)',
        '  d = _i2c.readfrom(addr, 6)',
        '  if metric == "TEMP":',
        '    return round(-45.0 + 175.0 * ((d[0] << 8) | d[1]) / 65535.0, 1)',
        '  return round(100.0 * ((d[3] << 8) | d[4]) / 65535.0, 1)',
      ].join('\n'),
    );
    return [
      `_read_sht3x(${block.getFieldValue('ADDR')}, "${block.getFieldValue('METRIC')}")`,
      Order.FUNCTION_CALL,
    ];
  };

  // 3. LM35 / TMP36 (Analog)
  pythonGenerator.forBlock['esp32_lm35_read'] = (block) => {
    const model = block.getFieldValue('MODEL');
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    if (model === 'TMP36') {
      return [`round(((${readExpr} * ${vRef * 1000} / ${maxVal}) - 500.0) / 10.0, 1)`, Order.FUNCTION_CALL];
    }
    return [`round((${readExpr} * ${vRef * 100} / ${maxVal}), 1)`, Order.FUNCTION_CALL];
  };

  // 4. NTC 10K Thermistor (Beta 3950)
  pythonGenerator.forBlock['esp32_ntc_read'] = (block) => {
    addDef('import_math', 'import math');
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    addDef(
      'helper_ntc',
      [
        'def _read_ntc(raw, max_val):',
        '  r = max(1, min(max_val - 1, raw))',
        '  res = 10000.0 * r / (max_val - r)',
        '  inv_t = (1.0 / 298.15) + math.log(res / 10000.0) / 3950.0',
        '  return round((1.0 / inv_t) - 273.15, 1)',
      ].join('\n'),
    );
    return [`_read_ntc(${readExpr}, ${maxVal})`, Order.FUNCTION_CALL];
  };

  // 5. MAX6675 K-Type Thermocouple
  pythonGenerator.forBlock['esp32_max6675_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    const sck = block.getFieldValue('SCK');
    const cs = block.getFieldValue('CS');
    const so = block.getFieldValue('SO');
    addDef(`pin_out_${sck}`, `_pin_out_${sck} = Pin(${formatMicroPythonPin(sck)}, Pin.OUT)`);
    addDef(`pin_out_${cs}`, `_pin_out_${cs} = Pin(${formatMicroPythonPin(cs)}, Pin.OUT, value=1)`);
    addDef(`pin_in_${so}`, `_pin_in_${so} = Pin(${formatMicroPythonPin(so)}, Pin.IN)`);
    addDef(
      'helper_max6675',
      [
        'def _read_max6675(sck, cs, so):',
        '  cs.value(0); time.sleep_us(10); v = 0',
        '  for _ in range(16):',
        '    sck.value(1); time.sleep_us(10)',
        '    v = (v << 1) | so.value()',
        '    sck.value(0); time.sleep_us(10)',
        '  cs.value(1)',
        '  return -1 if (v & 0x4) else round((v >> 3) * 0.25, 2)',
      ].join('\n'),
    );
    return [`_read_max6675(_pin_out_${sck}, _pin_out_${cs}, _pin_in_${so})`, Order.FUNCTION_CALL];
  };

  // 6. TDS / EC Water Quality (ppm or µS/cm)
  pythonGenerator.forBlock['esp32_tds_read'] = (block) => {
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    const unit = block.getFieldValue('UNIT') || 'TDS';
    addDef(
      'helper_tds',
      [
        'def _read_tds(v, ec=False):',
        '  tds = (133.42 * v**3 - 255.86 * v**2 + 857.39 * v) * 0.5',
        '  return round(tds * 2.0 if ec else tds, 1)',
      ].join('\n'),
    );
    return [`_read_tds(${readExpr} * ${vRef} / ${maxVal}, ${unit === 'EC' ? 'True' : 'False'})`, Order.FUNCTION_CALL];
  };

  // 7. Water pH (0 - 14)
  pythonGenerator.forBlock['esp32_ph_read'] = (block) => {
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(7.0 + ((2.5 - (${readExpr} * ${vRef} / ${maxVal})) / 0.18), 2)`, Order.FUNCTION_CALL];
  };

  // 8. Water Turbidity (%)
  pythonGenerator.forBlock['esp32_turbidity_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(max(0, min(100, (${maxVal} - ${readExpr}) * 100 / ${maxVal})), 1)`, Order.FUNCTION_CALL];
  };

  // 9. YF-S201 Water Flow (L/min, sampled over 250ms)
  pythonGenerator.forBlock['esp32_water_flow_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    addDef(
      'helper_flow',
      [
        'def _read_water_flow(p):',
        '  cnt, last = 0, p.value()',
        '  t0 = time.ticks_ms()',
        '  while time.ticks_diff(time.ticks_ms(), t0) < 250:',
        '    cur = p.value()',
        '    if cur != last and cur == 1: cnt += 1',
        '    last = cur',
        '  return round((cnt * 4.0) / 7.5, 2)',
      ].join('\n'),
    );
    return [`_read_water_flow(_pin_pu_${pin})`, Order.FUNCTION_CALL];
  };

  // 10. UV Index (0 - 15)
  pythonGenerator.forBlock['esp32_uv_read'] = (block) => {
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(max(0.0, (${readExpr} * ${vRef} / ${maxVal}) / 0.1), 1)`, Order.FUNCTION_CALL];
  };

  // 11. TCS34725 RGB Color Sensor (I2C 0x29)
  pythonGenerator.forBlock['esp32_tcs34725_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef(
      'helper_tcs34725',
      [
        '_tcs_ready = False',
        'def _read_tcs34725(ch):',
        '  global _tcs_ready',
        '  if not _tcs_ready:',
        '    _i2c.writeto_mem(0x29, 0x80, b"\\x03")',
        '    _tcs_ready = True',
        '  c, r, g, b = struct.unpack("<HHHH", _i2c.readfrom_mem(0x29, 0x94, 8))',
        '  if ch == "C": return c',
        '  if c == 0: return 0',
        '  val = r if ch == "R" else (g if ch == "G" else b)',
        '  return min(255, int(val * 255 / c))',
      ].join('\n'),
    );
    return [`_read_tcs34725("${block.getFieldValue('CHANNEL')}")`, Order.FUNCTION_CALL];
  };

  // 12. APDS-9960 Proximity (I2C 0x39)
  pythonGenerator.forBlock['esp32_apds9960_prox'] = () => {
    ensureI2c();
    addDef(
      'helper_apds9960',
      [
        '_apds_ready = False',
        'def _read_apds_prox():',
        '  global _apds_ready',
        '  if not _apds_ready:',
        '    _i2c.writeto_mem(0x39, 0x80, b"\\x05")',
        '    _apds_ready = True',
        '  return _i2c.readfrom_mem(0x39, 0x9C, 1)[0]',
      ].join('\n'),
    );
    return ['_read_apds_prox()', Order.FUNCTION_CALL];
  };

  // 13. VL53L0X Laser Distance (mm, I2C 0x29)
  pythonGenerator.forBlock['esp32_vl53l0x_read'] = () => {
    ensureI2c();
    addDef('import_time', 'import time');
    addDef(
      'helper_vl53l0x',
      [
        'def _read_vl53l0x():',
        '  _i2c.writeto_mem(0x29, 0x00, b"\\x01")',
        '  for _ in range(30):',
        '    if _i2c.readfrom_mem(0x29, 0x13, 1)[0] & 0x07: break',
        '    time.sleep_ms(5)',
        '  d = _i2c.readfrom_mem(0x29, 0x1E, 2)',
        '  _i2c.writeto_mem(0x29, 0x0B, b"\\x01")',
        '  return (d[0] << 8) | d[1]',
      ].join('\n'),
    );
    return ['_read_vl53l0x()', Order.FUNCTION_CALL];
  };

  // 14. Sharp GP2Y0A21 IR Distance (10 - 80 cm)
  pythonGenerator.forBlock['esp32_sharp_ir_read'] = (block) => {
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    return [
      `round(29.988 * (max(0.1, (${readExpr} * ${vRef} / ${maxVal})) ** -1.173), 1)`,
      Order.FUNCTION_CALL,
    ];
  };

  // 15. Microwave Radar RCWL-0516 / LD2410
  pythonGenerator.forBlock['esp32_radar_motion'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
    return [`(_pin_in_${pin}.value() == 1)`, Order.RELATIONAL];
  };

  // 16. HX711 Loadcell (24-bit)
  pythonGenerator.forBlock['esp32_hx711_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    const dt = block.getFieldValue('DT');
    const sck = block.getFieldValue('SCK');
    addDef(`pin_in_${dt}`, `_pin_in_${dt} = Pin(${formatMicroPythonPin(dt)}, Pin.IN)`);
    addDef(`pin_out_${sck}`, `_pin_out_${sck} = Pin(${formatMicroPythonPin(sck)}, Pin.OUT, value=0)`);
    addDef(
      'helper_hx711',
      [
        'def _read_hx711(dt, sck):',
        '  for _ in range(100):',
        '    if dt.value() == 0: break',
        '    time.sleep_ms(2)',
        '  v = 0',
        '  for _ in range(24):',
        '    sck.value(1); v = (v << 1) | dt.value(); sck.value(0)',
        '  sck.value(1); sck.value(0)',
        '  return (v - 0x1000000) if (v & 0x800000) else v',
      ].join('\n'),
    );
    return [`_read_hx711(_pin_in_${dt}, _pin_out_${sck})`, Order.FUNCTION_CALL];
  };

  // 17. FSR402 Force Sensor (%)
  pythonGenerator.forBlock['esp32_fsr_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  // 18. KY-040 Rotary Encoder step
  pythonGenerator.forBlock['esp32_encoder_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const clk = block.getFieldValue('CLK');
    const dt = block.getFieldValue('DT');
    addDef(`pin_pu_${clk}`, `_pin_pu_${clk} = Pin(${formatMicroPythonPin(clk)}, Pin.IN, Pin.PULL_UP)`);
    addDef(`pin_pu_${dt}`, `_pin_pu_${dt} = Pin(${formatMicroPythonPin(dt)}, Pin.IN, Pin.PULL_UP)`);
    addDef(
      'helper_encoder',
      [
        '_enc_prev = {}',
        'def _read_encoder(key, clk, dt):',
        '  c = clk.value()',
        '  prev = _enc_prev.get(key, c)',
        '  _enc_prev[key] = c',
        '  if c != prev and c == 0:',
        '    return 1 if dt.value() != c else -1',
        '  return 0',
      ].join('\n'),
    );
    return [`_read_encoder("${clk}_${dt}", _pin_pu_${clk}, _pin_pu_${dt})`, Order.FUNCTION_CALL];
  };

  // 19. CCS811 eCO2 / TVOC (I2C)
  pythonGenerator.forBlock['esp32_ccs811_read'] = (block) => {
    ensureI2c();
    addDef(
      'helper_ccs811',
      [
        '_ccs_ready = {}',
        'def _read_ccs811(addr, metric):',
        '  if addr not in _ccs_ready:',
        '    _i2c.writeto(addr, b"\\xF4")',
        '    _i2c.writeto_mem(addr, 0x01, b"\\x10")',
        '    _ccs_ready[addr] = True',
        '  d = _i2c.readfrom_mem(addr, 0x02, 4)',
        '  return ((d[0] << 8) | d[1]) if metric == "CO2" else ((d[2] << 8) | d[3])',
      ].join('\n'),
    );
    return [
      `_read_ccs811(${block.getFieldValue('ADDR')}, "${block.getFieldValue('METRIC')}")`,
      Order.FUNCTION_CALL,
    ];
  };

  // 20. Sharp PM2.5 Optical Dust (µg/m³)
  pythonGenerator.forBlock['esp32_dust_pm25_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    const ledPin = block.getFieldValue('LED_PIN');
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('ADC_PIN'));
    addDef(`pin_out_${ledPin}`, `_pin_out_${ledPin} = Pin(${formatMicroPythonPin(ledPin)}, Pin.OUT, value=1)`);
    addDef(
      'helper_pm25',
      [
        'def _read_pm25(led, read_fn, max_v, vref):',
        '  led.value(0); time.sleep_us(280)',
        '  raw = read_fn()',
        '  time.sleep_us(40); led.value(1)',
        '  volt = raw * vref / max_v',
        '  return round(max(0.0, (volt - 0.6) * 170.0), 1)',
      ].join('\n'),
    );
    return [
      `_read_pm25(_pin_out_${ledPin}, lambda: ${readExpr}, ${maxVal}, ${vRef})`,
      Order.FUNCTION_CALL,
    ];
  };

  // 21. ADXL345 3-Axis Accelerometer (I2C 0x53)
  pythonGenerator.forBlock['esp32_adxl345_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef(
      'helper_adxl345',
      [
        '_adxl_ready = False',
        'def _read_adxl345(axis):',
        '  global _adxl_ready',
        '  if not _adxl_ready:',
        '    _i2c.writeto_mem(0x53, 0x2D, b"\\x08")',
        '    _adxl_ready = True',
        '  x, y, z = struct.unpack("<hhh", _i2c.readfrom_mem(0x53, 0x32, 6))',
        '  v = x if axis == "X" else (y if axis == "Y" else z)',
        '  return round(v * 0.0039, 2)',
      ].join('\n'),
    );
    return [`_read_adxl345("${block.getFieldValue('AXIS')}")`, Order.FUNCTION_CALL];
  };

  // 22. QMC5883L Digital Compass (I2C 0x0D)
  pythonGenerator.forBlock['esp32_qmc5883_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef('import_math', 'import math');
    addDef(
      'helper_qmc5883',
      [
        '_qmc_ready = False',
        'def _read_qmc5883(metric):',
        '  global _qmc_ready',
        '  if not _qmc_ready:',
        '    _i2c.writeto_mem(0x0D, 0x0B, b"\\x01")',
        '    _i2c.writeto_mem(0x0D, 0x09, b"\\x1D")',
        '    _qmc_ready = True',
        '  x, y, z = struct.unpack("<hhh", _i2c.readfrom_mem(0x0D, 0x00, 6))',
        '  if metric == "X": return x',
        '  if metric == "Y": return y',
        '  if metric == "Z": return z',
        '  deg = math.degrees(math.atan2(y, x))',
        '  return round(deg + 360.0 if deg < 0 else deg, 1)',
      ].join('\n'),
    );
    return [`_read_qmc5883("${block.getFieldValue('METRIC')}")`, Order.FUNCTION_CALL];
  };

  // 23. NEO-6M / NEO-M8N GPS (UART NMEA)
  pythonGenerator.forBlock['esp32_gps_read'] = (block) => {
    addDef('import_uart', 'from machine import UART');
    const rx = block.getFieldValue('RX');
    const tx = block.getFieldValue('TX');
    addDef(
      `gps_uart_${rx}_${tx}`,
      `_gps_uart = UART(1, baudrate=9600, rx=${formatMicroPythonPin(rx)}, tx=${formatMicroPythonPin(tx)})`,
    );
    addDef(
      'helper_gps',
      [
        '_gps_state = {"LAT": 0.0, "LON": 0.0, "SPEED": 0.0}',
        'def _nmea_deg(raw, hemi):',
        '  if not raw: return 0.0',
        '  v = float(raw)',
        '  d = int(v // 100)',
        '  res = d + (v - d * 100) / 60.0',
        '  return -res if hemi in ("S", "W") else res',
        'def _read_gps(metric):',
        '  while _gps_uart.any():',
        '    line = _gps_uart.readline()',
        '    if not line: break',
        '    try:',
        '      s = line.decode("ascii", "ignore").strip()',
        '      if s.startswith(("$GPRMC", "$GNRMC")):',
        '        p = s.split(",")',
        '        if len(p) > 7 and p[2] == "A":',
        '          _gps_state["LAT"] = round(_nmea_deg(p[3], p[4]), 6)',
        '          _gps_state["LON"] = round(_nmea_deg(p[5], p[6]), 6)',
        '          _gps_state["SPEED"] = round(float(p[7] or 0) * 1.852, 1)',
        '    except Exception: pass',
        '  return _gps_state[metric]',
      ].join('\n'),
    );
    return [`_read_gps("${block.getFieldValue('METRIC')}")`, Order.FUNCTION_CALL];
  };

  // 24. INA219 DC Power Monitor (I2C 0x40)
  pythonGenerator.forBlock['esp32_ina219_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef(
      'helper_ina219',
      [
        'def _read_ina219(metric):',
        '  shunt_mv = struct.unpack(">h", _i2c.readfrom_mem(0x40, 0x01, 2))[0] * 0.01',
        '  bus_v = (struct.unpack(">H", _i2c.readfrom_mem(0x40, 0x02, 2))[0] >> 3) * 0.004',
        '  curr_ma = shunt_mv / 0.1',
        '  if metric == "VOLT": return round(bus_v, 2)',
        '  if metric == "CURR": return round(curr_ma, 1)',
        '  return round(bus_v * curr_ma, 1)',
      ].join('\n'),
    );
    return [`_read_ina219("${block.getFieldValue('METRIC')}")`, Order.FUNCTION_CALL];
  };

  // 25. ACS712 Current Sensor (A)
  pythonGenerator.forBlock['esp32_acs712_read'] = (block) => {
    const sens = block.getFieldValue('SENS');
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    return [
      `round(((${readExpr} * ${vRef * 1000} / ${maxVal}) - ${(vRef * 1000) / 2}) / ${sens}.0, 2)`,
      Order.FUNCTION_CALL,
    ];
  };

  // 26. DC Voltage Sensor 0-25V (5:1 divider)
  pythonGenerator.forBlock['esp32_voltage_read'] = (block) => {
    const { readExpr, maxVal, vRef } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round((${readExpr} * ${vRef} / ${maxVal}) * 5.0, 2)`, Order.FUNCTION_CALL];
  };

  // 27. MAX30102 Heart-Rate / SpO2 PPG (I2C 0x57)
  pythonGenerator.forBlock['esp32_max30102_read'] = (block) => {
    ensureI2c();
    addDef(
      'helper_max30102',
      [
        '_max30102_ready = False',
        'def _read_max30102(ch):',
        '  global _max30102_ready',
        '  if not _max30102_ready:',
        '    _i2c.writeto_mem(0x57, 0x09, b"\\x03")',
        '    _i2c.writeto_mem(0x57, 0x0C, b"\\x24")',
        '    _i2c.writeto_mem(0x57, 0x0D, b"\\x24")',
        '    _max30102_ready = True',
        '  d = _i2c.readfrom_mem(0x57, 0x07, 6)',
        '  red = ((d[0] << 16) | (d[1] << 8) | d[2]) & 0x3FFFF',
        '  ir = ((d[3] << 16) | (d[4] << 8) | d[5]) & 0x3FFFF',
        '  return ir if ch == "IR" else red',
      ].join('\n'),
    );
    return [`_read_max30102("${block.getFieldValue('CH')}")`, Order.FUNCTION_CALL];
  };

  // 28. VS1838B IR Remote Receiver (active LOW)
  pythonGenerator.forBlock['esp32_ir_recv_active'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };
}
