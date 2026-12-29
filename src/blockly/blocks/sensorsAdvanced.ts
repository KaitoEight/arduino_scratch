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

/**
 * Registers advanced agricultural, environmental, medical/biometric,
 * robotics/navigation, and industrial/AC-power sensor blocks.
 */
export function registerAdvancedSensorBlocks(): void {
  // =========================================================================
  // 1. Agriculture & Hydroponics (Magnetic Water Float Switch)
  // =========================================================================
  Blockly.Blocks['esp32_water_float_switch'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Phao từ báo mức nước (Float Switch) chân', 'Water Level Float Switch pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('phao đóng (đầy nước)?', 'triggered (closed)?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Cảm biến mức nước dạng phao từ đóng/ngắt tiếp điểm (PULL_UP, nối giữa chân GPIO và GND).',
          'Magnetic reed float switch for water tank level detection (wired between GPIO and GND with PULL_UP).',
        ),
      );
    },
  };

  // =========================================================================
  // 2. Advanced Weather, Air Quality & Dust
  // (BMP180, BME280, MQ-4, MQ-7, MQ-135, PMS5003 Laser Dust, Raindrop Analog + Digital)
  // =========================================================================
  Blockly.Blocks['esp32_bmp180_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc BMP180', 'Read BMP180'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Áp suất (hPa)', 'Pressure (hPa)'), 'PRESSURE'],
            [L('Nhiệt độ (°C)', 'Temperature (°C)'), 'TEMP'],
            [L('Độ cao (m)', 'Altitude (m)'), 'ALTITUDE'],
          ]),
          'METRIC',
        )
        .appendField('(I2C 0x77)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo áp suất khí quyển (hPa), nhiệt độ (°C) và độ cao ước tính (m) từ cảm biến BMP180 (I2C 0x77).',
          'Read barometric pressure (hPa), temperature (°C), or altitude (m) from a BMP180 I2C sensor (0x77).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_bme280_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Đọc BME280', 'Read BME280'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Nhiệt độ (°C)', 'Temperature (°C)'), 'TEMP'],
            [L('Độ ẩm (%)', 'Humidity (%)'), 'HUM'],
            [L('Áp suất (hPa)', 'Pressure (hPa)'), 'PRESSURE'],
            [L('Độ cao (m)', 'Altitude (m)'), 'ALTITUDE'],
          ]),
          'METRIC',
        )
        .appendField('I2C')
        .appendField(
          new Blockly.FieldDropdown([
            ['0x76', '0x76'],
            ['0x77', '0x77'],
          ]),
          'ADDR',
        );
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nhiệt độ, độ ẩm không khí, áp suất khí quyển và độ cao chính xác cao từ cảm biến BME280 qua I2C.',
          'Read high-accuracy temperature, humidity, pressure, and altitude from a Bosch BME280 I2C sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_mq4_methane_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Khí Metan CH4 / Khí tự nhiên MQ-4 (%) chân ADC', 'MQ-4 Methane (CH4) & CNG (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nồng độ khí Metan (CH4) và khí tự nhiên CNG (0 - 100%) bằng cảm biến MQ-4.',
          'Measure Methane (CH4) and natural gas concentration (0 - 100%) using an MQ-4 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_mq7_co_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Khí độc Carbon Monoxide (CO) MQ-7 (%) chân ADC', 'MQ-7 Carbon Monoxide (CO %) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Phát hiện và đo nồng độ khí độc Carbon Monoxide CO (0 - 100%) bằng cảm biến MQ-7.',
          'Measure toxic Carbon Monoxide (CO) gas level (0 - 100%) using an MQ-7 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_mq135_air_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(
          L(
            'Chất lượng không khí MQ-135 (NH3/Benzen/CO2 %) chân ADC',
            'MQ-135 Air Quality (NH3/Benzene/CO2 %) ADC pin',
          ),
        )
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo mức ô nhiễm không khí (NH3, Benzen, khói thuốc, CO2: 0 - 100%) từ cảm biến MQ-135.',
          'Measure air quality / pollution (NH3, Benzene, smoke, CO2: 0 - 100%) using an MQ-135 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_pms5003_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Bụi mịn Laser PMS5003 đọc', 'PMS5003 Laser Dust'))
        .appendField(
          new Blockly.FieldDropdown([
            ['PM2.5 (µg/m³)', 'PM25'],
            ['PM10 (µg/m³)', 'PM10'],
            ['PM1.0 (µg/m³)', 'PM1'],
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
          'Đọc nồng độ bụi mịn PM1.0, PM2.5 và PM10 (µg/m³) chính xác cao từ cảm biến laser Plantower PMS5003 / PMS7003 (UART 9600).',
          'Read PM1.0, PM2.5, and PM10 particulate matter (µg/m³) from a Plantower PMS5003 / PMS7003 UART laser dust sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_raindrop_analog'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Mưa (Raindrop %) chân ADC', 'Raindrop Sensor Wetness (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo lượng nước mưa trên tấm mạch cảm biến mưa Raindrop (0% = khô ráo, 100% = mưa lớn).',
          'Measure rainfall wetness percentage on a large Raindrop trace board (0% = dry, 100% = heavy rain).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_raindrop_digital'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến Mưa (Raindrop DO) chân', 'Raindrop Sensor DO pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(L('trời đang mưa?', 'is raining?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Kiểm tra ngõ ra số DO của mạch so sánh LM393 đi kèm tấm cảm biến mưa Raindrop (mức THẤP khi có mưa).',
          'Check digital comparator DO output of a Raindrop Sensor module (pulls LOW when wet).',
        ),
      );
    },
  };

  // =========================================================================
  // 3. Medical & Biometrics
  // (Pulse XD-58C, MAX30100, Fingerprint AS608/R307, EMG Muscle, MLX90614 IR Thermometer)
  // =========================================================================
  Blockly.Blocks['esp32_pulse_xd58c_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhịp tim quang học XD-58C đọc', 'Pulse Sensor XD-58C'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Nhịp tim ước tính (BPM)', 'Heart Rate (BPM)'), 'BPM'],
            [L('Biên độ xung mạch (%)', 'Pulse Waveform (%)'), 'RAW'],
          ]),
          'MODE',
        )
        .appendField(L('chân ADC', 'ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo nhịp tim (BPM) hoặc biên độ sóng mạch quang học từ cảm biến nhịp tim đầu ngón tay XD-58C / PulseSensor.',
          'Measure estimated heart rate (BPM) or optical pulse waveform (%) from an XD-58C analog pulse sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_max30100_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhịp tim / SpO2 MAX30100 kênh', 'MAX30100 Heart/SpO2 channel'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Hồng ngoại (IR - Nhịp tim)', 'Infrared (IR Pulse)'), 'IR'],
            [L('Ánh sáng Đỏ (Red - SpO2)', 'Red LED (SpO2)'), 'RED'],
          ]),
          'CH',
        )
        .appendField('(I2C 0x57)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc tín hiệu xung quang học 16-bit IR / Red từ cảm biến nhịp tim & oxy máu MAX30100 (I2C 0x57).',
          'Read 16-bit optical PPG FIFO sample (IR / Red) from a MAX30100 pulse oximeter (I2C 0x57).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_fingerprint_check'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Vân tay AS608 / R307 quét ID khớp (-1 = sai) RX', 'AS608 / R307 Fingerprint ID (-1 = none) RX'))
        .appendField(digitalInPinField(), 'RX')
        .appendField('TX')
        .appendField(digitalOutPinField(), 'TX');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Quét và đối chiếu vân tay quang học trên cảm biến AS608 / R307 (UART 57600): trả về số ID (0..299) nếu khớp, hoặc -1 nếu chưa đặt tay / sai vân tay.',
          'Capture and match finger on an AS608 / R307 optical UART fingerprint sensor: returns matched template ID (>=0) or -1.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_fingerprint_detected'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Vân tay AS608 / R307 khớp hợp lệ? RX', 'AS608 / R307 Fingerprint matched? RX'))
        .appendField(digitalInPinField(), 'RX')
        .appendField('TX')
        .appendField(digitalOutPinField(), 'TX');
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Trả về Đúng khi cảm biến vân tay quang học AS608 / R307 nhận diện được vân tay đã lưu.',
          'Returns true when the AS608 / R307 optical fingerprint reader matches an enrolled finger.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_emg_muscle_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Điện cơ bắp EMG Muscle (%) chân ADC', 'EMG Muscle Activity (%) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo mức độ co cơ điện sinh học sEMG (0 - 100%) để điều khiển cánh tay robot sinh học (MyoWare / EMG Sensor).',
          'Measure surface electromyography (EMG) muscle contraction intensity (0 - 100%) for prosthetic/robot control.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_mlx90614_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Nhiệt kế hồng ngoại MLX90614 đọc', 'MLX90614 IR Thermometer'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Thân nhiệt / Vật thể (°C)', 'Object / Body Temp (°C)'), 'OBJ'],
            [L('Nhiệt độ Môi trường (°C)', 'Ambient Temp (°C)'), 'AMB'],
          ]),
          'TARGET',
        )
        .appendField('(I2C 0x5A)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo thân nhiệt hoặc nhiệt độ bề mặt vật thể từ xa không tiếp xúc bằng cảm biến hồng ngoại y tế MLX90614 (I2C 0x5A).',
          'Measure non-contact object/body or ambient temperature (°C) using an MLX90614 medical IR thermometer (I2C 0x5A).',
        ),
      );
    },
  };

  // =========================================================================
  // 4. Robotics, Navigation & Precision
  // (MPU9250 9-Axis IMU, HMC5883L Compass, TCS3200 RGB Frequency Color Sensor)
  // =========================================================================
  Blockly.Blocks['esp32_mpu9250_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('IMU 9 trục MPU9250 đọc', 'MPU9250 9-Axis IMU'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Góc nghiêng Pitch (°)', 'Pitch Angle (°)'), 'PITCH'],
            [L('Góc nghiêng Roll (°)', 'Roll Angle (°)'), 'ROLL'],
            [L('Gia tốc X (g)', 'Accel X (g)'), 'AX'],
            [L('Gia tốc Y (g)', 'Accel Y (g)'), 'AY'],
            [L('Gia tốc Z (g)', 'Accel Z (g)'), 'AZ'],
            [L('Con quay X (°/s)', 'Gyro X (°/s)'), 'GX'],
            [L('Con quay Y (°/s)', 'Gyro Y (°/s)'), 'GY'],
            [L('Con quay Z (°/s)', 'Gyro Z (°/s)'), 'GZ'],
            [L('Từ kế X (µT)', 'Mag X (µT)'), 'MX'],
            [L('Từ kế Y (µT)', 'Mag Y (µT)'), 'MY'],
            [L('Từ kế Z (µT)', 'Mag Z (µT)'), 'MZ'],
          ]),
          'METRIC',
        )
        .appendField('(I2C 0x68)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc góc nghiêng Pitch/Roll, gia tốc 3 trục, con quay 3 trục và từ kế AK8963 3 trục từ cảm biến IMU 9 trục MPU9250.',
          'Read Pitch/Roll angles, 3-axis accelerometer, 3-axis gyroscope, and 3-axis AK8963 magnetometer from an MPU9250 9-DOF IMU.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_hmc5883l_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('La bàn số HMC5883L đọc', 'HMC5883L Compass'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Góc phương vị (0-360°)', 'Heading (0-360°)'), 'HEADING'],
            [L('Từ trường X', 'Mag X'), 'X'],
            [L('Từ trường Y', 'Mag Y'), 'Y'],
            [L('Từ trường Z', 'Mag Z'), 'Z'],
          ]),
          'METRIC',
        )
        .appendField('(I2C 0x1E)');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đọc góc phương hướng Bắc từ (0 - 360°) hoặc từ trường 3 trục từ la bàn số Honeywell HMC5883L (GY-273, I2C 0x1E).',
          'Read compass heading (0 - 360°) or 3-axis magnetic vector from a Honeywell HMC5883L magnetometer (I2C 0x1E).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_tcs3200_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Cảm biến màu TCS3200 kênh', 'TCS3200 Color channel'))
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('Đỏ (Red)', 'Red (R)'), 'R'],
            [L('Xanh lá (Green)', 'Green (G)'), 'G'],
            [L('Xanh dương (Blue)', 'Blue (B)'), 'B'],
          ]),
          'CHANNEL',
        )
        .appendField('S2')
        .appendField(digitalOutPinField(), 'S2')
        .appendField('S3')
        .appendField(digitalOutPinField(), 'S3')
        .appendField('OUT')
        .appendField(digitalInPinField(), 'OUT');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo cường độ màu Đỏ / Lục / Lam (0 - 255) từ cảm biến màu sắc quang-tần số TCS3200 / TCS230 (nối S0=VCC, S1=GND để chia tần 20%).',
          'Read RGB color intensity (0 - 255) from a TCS3200 / TCS230 frequency color sensor (wire S0=VCC, S1=GND for 20% scaling).',
        ),
      );
    },
  };

  // =========================================================================
  // 5. Industrial & AC/DC Power Monitoring
  // (ACS712 AC RMS, ZMPT101B AC 220V RMS, LJ12A3 Inductive, LJC18A3 Capacitive)
  // =========================================================================
  Blockly.Blocks['esp32_acs712_ac_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Dòng điện xoay chiều AC ACS712 (A RMS) loại', 'ACS712 AC Current (A RMS) range'))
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
          'Đo dòng điện xoay chiều hiệu dụng AC RMS (50/60Hz, đơn vị Ampe) của tải điện lưới qua cảm biến Hall ACS712.',
          'Measure 50/60Hz AC RMS load current in Amperes by sampling peak-to-peak waveform on an ACS712 sensor.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_zmpt101b_read'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Điện áp xoay chiều AC ZMPT101B (V RMS) chân ADC', 'ZMPT101B AC Voltage (V RMS) ADC pin'))
        .appendField(adcPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Đo điện áp lưới điện xoay chiều AC 110V / 220V (giá trị hiệu dụng V RMS, 0 - 250V) qua biến áp cách ly an toàn ZMPT101B.',
          'Measure AC mains RMS voltage (0 - 250V AC, 50/60Hz) safely via a ZMPT101B active voltage transformer module.',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_lj12a3_inductive'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Tiệm cận từ LJ12A3 (Kim loại) chân', 'LJ12A3 Inductive Metal Proximity pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('NPN (Kích THẤP)', 'NPN (Active LOW)'), 'NPN'],
            [L('PNP (Kích CAO)', 'PNP (Active HIGH)'), 'PNP'],
          ]),
          'TYPE',
        )
        .appendField(L('có kim loại?', 'metal near?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Cảm biến tiệm cận cảm ứng từ công nghiệp LJ12A3-4-Z/BX phát hiện vật kim loại không tiếp xúc (lưu ý dùng opto hoặc cầu phân áp cho ngõ ra 6-36V!).',
          'Industrial LJ12A3 inductive proximity sensor detects metal objects without contact (use optocoupler/divider on 6-36V output!).',
        ),
      );
    },
  };

  Blockly.Blocks['esp32_ljc18a3_capacitive'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField(L('Tiệm cận điện dung LJC18A3 (Kim loại/Phi kim) chân', 'LJC18A3 Capacitive Proximity pin'))
        .appendField(digitalInPinField(), 'PIN')
        .appendField(
          new Blockly.FieldDropdown(() => [
            [L('NPN (Kích THẤP)', 'NPN (Active LOW)'), 'NPN'],
            [L('PNP (Kích CAO)', 'PNP (Active HIGH)'), 'PNP'],
          ]),
          'TYPE',
        )
        .appendField(L('phát hiện vật?', 'object near?'));
      this.setOutput(true, 'Boolean');
      this.setStyle('sensor_blocks');
      this.setTooltip(
        L(
          'Cảm biến tiệm cận điện dung công nghiệp LJC18A3 phát hiện cả kim loại lẫn phi kim (nhựa, gỗ, hạt, mực chất lỏng qua thành bình).',
          'Industrial LJC18A3 capacitive proximity sensor detects both metal and non-metal materials (plastic, wood, grain, liquid level).',
        ),
      );
    },
  };
}
