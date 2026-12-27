import type * as Blockly from 'blockly';
import { getTranslations, type Language } from '../i18n';

export function getStemToolbox(lang: Language): Blockly.utils.toolbox.ToolboxDefinition {
  const tr = getTranslations(lang);
  const tb = tr.toolbox;

  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category',
        name: tb.lifecycle,
        categorystyle: 'lifecycle_category',
        contents: [
          { kind: 'block', type: 'esp32_on_start' },
          { kind: 'block', type: 'esp32_forever' },
        ],
      },
      {
        kind: 'category',
        name: tb.gpio,
        categorystyle: 'gpio_category',
        contents: [
          { kind: 'block', type: 'esp32_builtin_led' },
          { kind: 'block', type: 'esp32_digital_write' },
          { kind: 'block', type: 'esp32_digital_read' },
          { kind: 'block', type: 'esp32_button_pressed' },
        ],
      },
      {
        kind: 'category',
        name: tb.pwmServo,
        categorystyle: 'pwm_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_pwm_write',
            inputs: {
              DUTY: { shadow: { type: 'math_number', fields: { NUM: 50 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_servo_angle',
            inputs: {
              ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        name: tb.adc,
        categorystyle: 'adc_category',
        contents: [
          { kind: 'block', type: 'esp32_adc_read' },
          { kind: 'block', type: 'esp32_joystick_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsEnv,
        categorystyle: 'sensor_category',
        contents: [
          { kind: 'block', type: 'esp32_dht_read' },
          { kind: 'block', type: 'esp32_aht20_read' },
          { kind: 'block', type: 'esp32_sht3x_read' },
          { kind: 'block', type: 'esp32_ds18b20_read' },
          { kind: 'block', type: 'esp32_bmp280_read' },
          { kind: 'block', type: 'esp32_lm35_read' },
          { kind: 'block', type: 'esp32_ntc_read' },
          { kind: 'block', type: 'esp32_max6675_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsWater,
        categorystyle: 'sensor_water_category',
        contents: [
          { kind: 'block', type: 'esp32_soil_moisture_read' },
          { kind: 'block', type: 'esp32_water_level_read' },
          { kind: 'block', type: 'esp32_tds_read' },
          { kind: 'block', type: 'esp32_ph_read' },
          { kind: 'block', type: 'esp32_turbidity_read' },
          { kind: 'block', type: 'esp32_water_flow_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsLight,
        categorystyle: 'sensor_light_category',
        contents: [
          { kind: 'block', type: 'esp32_ldr_read' },
          { kind: 'block', type: 'esp32_bh1750_read' },
          { kind: 'block', type: 'esp32_uv_read' },
          { kind: 'block', type: 'esp32_tcs34725_read' },
          { kind: 'block', type: 'esp32_apds9960_prox' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsDist,
        categorystyle: 'sensor_dist_category',
        contents: [
          { kind: 'block', type: 'esp32_ultrasonic_read' },
          { kind: 'block', type: 'esp32_vl53l0x_read' },
          { kind: 'block', type: 'esp32_sharp_ir_read' },
          { kind: 'block', type: 'esp32_ir_obstacle' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsMotion,
        categorystyle: 'sensor_motion_category',
        contents: [
          { kind: 'block', type: 'esp32_pir_motion' },
          { kind: 'block', type: 'esp32_radar_motion' },
          { kind: 'block', type: 'esp32_touch_sensor' },
          { kind: 'block', type: 'esp32_vibration_sensor' },
          { kind: 'block', type: 'esp32_magnetic_detected' },
          { kind: 'block', type: 'esp32_hx711_read' },
          { kind: 'block', type: 'esp32_fsr_read' },
          { kind: 'block', type: 'esp32_encoder_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsGasImu,
        categorystyle: 'sensor_gas_category',
        contents: [
          { kind: 'block', type: 'esp32_gas_sensor_read' },
          { kind: 'block', type: 'esp32_ccs811_read' },
          { kind: 'block', type: 'esp32_dust_pm25_read' },
          { kind: 'block', type: 'esp32_flame_detected' },
          { kind: 'block', type: 'esp32_sound_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsImuGps,
        categorystyle: 'sensor_imu_category',
        contents: [
          { kind: 'block', type: 'esp32_mpu6050_read' },
          { kind: 'block', type: 'esp32_adxl345_read' },
          { kind: 'block', type: 'esp32_qmc5883_read' },
          { kind: 'block', type: 'esp32_gps_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.sensorsPowerBio,
        categorystyle: 'sensor_power_category',
        contents: [
          { kind: 'block', type: 'esp32_ina219_read' },
          { kind: 'block', type: 'esp32_acs712_read' },
          { kind: 'block', type: 'esp32_voltage_read' },
          { kind: 'block', type: 'esp32_max30102_read' },
          { kind: 'block', type: 'esp32_ir_recv_active' },
        ],
      },
      {
        kind: 'category',
        name: tb.oled,
        categorystyle: 'oled_category',
        contents: [
          { kind: 'block', type: 'esp32_oled_init' },
          {
            kind: 'block',
            type: 'esp32_oled_text',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'software.smlab' } } },
              X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_oled_shape',
            inputs: {
              X1: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              Y1: { shadow: { type: 'math_number', fields: { NUM: 16 } } },
              X2: { shadow: { type: 'math_number', fields: { NUM: 120 } } },
              Y2: { shadow: { type: 'math_number', fields: { NUM: 20 } } },
            },
          },
          { kind: 'block', type: 'esp32_oled_clear' },
          { kind: 'block', type: 'esp32_oled_invert' },
        ],
      },
      {
        kind: 'category',
        name: tb.lcd,
        categorystyle: 'lcd_category',
        contents: [
          { kind: 'block', type: 'esp32_lcd_init' },
          {
            kind: 'block',
            type: 'esp32_lcd_print',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'Xin chao!' } } },
              ROW: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              COL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_lcd_clear' },
          { kind: 'block', type: 'esp32_lcd_backlight' },
        ],
      },
      {
        kind: 'category',
        name: tb.timing,
        categorystyle: 'timing_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_sleep_s',
            inputs: {
              SEC: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_sleep_ms',
            inputs: {
              MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        name: tb.serial,
        categorystyle: 'serial_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_serial_print',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: tb.defaultPrintText } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        name: tb.wifi,
        categorystyle: 'wifi_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_wifi_start_ap',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: 'SMLAB-ESP32' } } },
              PASS: { shadow: { type: 'text', fields: { TEXT: '12345678' } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_wifi_connect',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: tb.defaultWifiSsid } } },
              PASS: { shadow: { type: 'text', fields: { TEXT: tb.defaultWifiPass } } },
            },
          },
          { kind: 'block', type: 'esp32_wifi_is_connected' },
          { kind: 'block', type: 'esp32_wifi_ip' },
        ],
      },
      { kind: 'sep' },
      {
        kind: 'category',
        name: tb.logic,
        colour: '#5B80A5',
        contents: [
          { kind: 'block', type: 'controls_if' },
          { kind: 'block', type: 'logic_compare' },
          { kind: 'block', type: 'logic_operation' },
          { kind: 'block', type: 'logic_negate' },
          { kind: 'block', type: 'logic_boolean' },
        ],
      },
      {
        kind: 'category',
        name: tb.loops,
        colour: '#5BA55B',
        contents: [
          {
            kind: 'block',
            type: 'controls_repeat_ext',
            inputs: {
              TIMES: { shadow: { type: 'math_number', fields: { NUM: 5 } } },
            },
          },
          { kind: 'block', type: 'controls_whileUntil' },
          {
            kind: 'block',
            type: 'controls_for',
            inputs: {
              FROM: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
              TO: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
              BY: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            },
          },
          { kind: 'block', type: 'controls_flow_statements' },
        ],
      },
      {
        kind: 'category',
        name: tb.math,
        colour: '#5B67A5',
        contents: [
          { kind: 'block', type: 'math_number', fields: { NUM: 0 } },
          { kind: 'block', type: 'math_arithmetic' },
          { kind: 'block', type: 'math_round' },
          {
            kind: 'block',
            type: 'math_random_int',
            inputs: {
              FROM: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
              TO: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        name: tb.text,
        colour: '#5BA58C',
        contents: [
          { kind: 'block', type: 'text' },
          { kind: 'block', type: 'text_join' },
          { kind: 'block', type: 'text_length' },
        ],
      },
      {
        kind: 'category',
        name: tb.variables,
        colour: '#A55B80',
        custom: 'VARIABLE',
      },
      {
        kind: 'category',
        name: tb.functions,
        colour: '#995BA5',
        custom: 'PROCEDURE',
      },
    ],
  };
}
