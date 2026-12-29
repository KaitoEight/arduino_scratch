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
      // =====================================================================
      // 1. Cảm biến Môi trường & Khí (8 modules)
      // =====================================================================
      {
        kind: 'category',
        name: tb.kit1EnvGas,
        categorystyle: 'kit_env_category',
        contents: [
          { kind: 'block', type: 'esp32_dht_read' },
          { kind: 'block', type: 'esp32_ds18b20_read' },
          { kind: 'block', type: 'esp32_ntc_read' },
          { kind: 'block', type: 'esp32_mq2_gas_read' },
          { kind: 'block', type: 'esp32_mq3_alcohol_read' },
          { kind: 'block', type: 'esp32_steam_read' },
          { kind: 'block', type: 'esp32_flame_detected' },
          { kind: 'block', type: 'esp32_flame_analog_read' },
          { kind: 'block', type: 'esp32_ldr_read' },
        ],
      },
      // =====================================================================
      // 2. Cảm biến Chuyển động, Khoảng cách & Lực (9 modules)
      // =====================================================================
      {
        kind: 'category',
        name: tb.kit2MotionDistForce,
        categorystyle: 'kit_motion_category',
        contents: [
          { kind: 'block', type: 'esp32_pir_motion' },
          { kind: 'block', type: 'esp32_ultrasonic_read' },
          { kind: 'block', type: 'esp32_obstacle_avoidance' },
          { kind: 'block', type: 'esp32_line_tracking' },
          { kind: 'block', type: 'esp32_photo_interrupter' },
          { kind: 'block', type: 'esp32_adxl345_read' },
          { kind: 'block', type: 'esp32_tilt_sensor' },
          { kind: 'block', type: 'esp32_collision_sensor' },
          { kind: 'block', type: 'esp32_fsr_read' },
        ],
      },
      // =====================================================================
      // 3. Cảm biến Từ trường, Âm thanh & Nhận dạng (6 modules)
      // =====================================================================
      {
        kind: 'category',
        name: tb.kit3MagSoundId,
        categorystyle: 'kit_mag_category',
        contents: [
          { kind: 'block', type: 'esp32_hall_sensor' },
          { kind: 'block', type: 'esp32_reed_switch' },
          { kind: 'block', type: 'esp32_sound_read' },
          { kind: 'block', type: 'esp32_rfid_card_present' },
          { kind: 'block', type: 'esp32_rfid_read_uid' },
          { kind: 'block', type: 'esp32_ir_recv_active' },
          { kind: 'block', type: 'esp32_ir_recv_code' },
          {
            kind: 'block',
            type: 'esp32_ds1307_set',
            inputs: {
              YEAR: { shadow: { type: 'math_number', fields: { NUM: 2026 } } },
              MONTH: { shadow: { type: 'math_number', fields: { NUM: 12 } } },
              DAY: { shadow: { type: 'math_number', fields: { NUM: 29 } } },
              HOUR: { shadow: { type: 'math_number', fields: { NUM: 16 } } },
              MIN: { shadow: { type: 'math_number', fields: { NUM: 30 } } },
              SEC: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_ds1307_read' },
        ],
      },
      // =====================================================================
      // 4. Module Giao tiếp & Nhập liệu (Input) (6 modules)
      // =====================================================================
      {
        kind: 'category',
        name: tb.kit4InputComm,
        categorystyle: 'kit_input_category',
        contents: [
          { kind: 'block', type: 'esp32_button_pressed' },
          { kind: 'block', type: 'esp32_ad_button_5ch' },
          { kind: 'block', type: 'esp32_ad_button_is_pressed' },
          { kind: 'block', type: 'esp32_touch_sensor' },
          { kind: 'block', type: 'esp32_potentiometer_read' },
          { kind: 'block', type: 'esp32_encoder_read' },
          { kind: 'block', type: 'esp32_encoder_sw_pressed' },
          { kind: 'block', type: 'esp32_joystick_axis_read' },
          { kind: 'block', type: 'esp32_joystick_sw_pressed' },
        ],
      },
      // =====================================================================
      // 5. Module Hiển thị, Ánh sáng & Âm thanh (Output) (10 modules)
      // =====================================================================
      {
        kind: 'category',
        name: tb.kit5OutputDisplayAudio,
        categorystyle: 'kit_output_category',
        contents: [
          { kind: 'block', type: 'esp32_led_module' },
          {
            kind: 'block',
            type: 'esp32_led_brightness',
            inputs: {
              BRIGHTNESS: { shadow: { type: 'math_number', fields: { NUM: 80 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_rgb_led_module',
            inputs: {
              R: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
              G: { shadow: { type: 'math_number', fields: { NUM: 64 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_sk6812_set_pixel',
            inputs: {
              COUNT: { shadow: { type: 'math_number', fields: { NUM: 4 } } },
              INDEX: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              R: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              G: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 150 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_sk6812_fill',
            inputs: {
              COUNT: { shadow: { type: 'math_number', fields: { NUM: 4 } } },
              R: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              G: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 150 } } },
            },
          },
          { kind: 'block', type: 'esp32_traffic_lights' },
          { kind: 'block', type: 'esp32_laser_module' },
          { kind: 'block', type: 'esp32_ht16k33_icon' },
          { kind: 'block', type: 'esp32_ht16k33_clear' },
          {
            kind: 'block',
            type: 'esp32_tm1650_number',
            inputs: {
              NUM: { shadow: { type: 'math_number', fields: { NUM: 1234 } } },
            },
          },
          { kind: 'block', type: 'esp32_tm1650_clear' },
          {
            kind: 'block',
            type: 'esp32_lcd128x32_text',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'SMLAB 128x32' } } },
              X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_lcd128x32_clear' },
          { kind: 'block', type: 'esp32_active_buzzer' },
          {
            kind: 'block',
            type: 'esp32_active_buzzer_beep',
            inputs: {
              MS: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_amp8002b_tone',
            inputs: {
              FREQ: { shadow: { type: 'math_number', fields: { NUM: 523 } } },
              MS: { shadow: { type: 'math_number', fields: { NUM: 300 } } },
            },
          },
          { kind: 'block', type: 'esp32_amp8002b_stop' },
        ],
      },
      // =====================================================================
      // 6. Module Chấp hành & Đóng ngắt (3 modules)
      // =====================================================================
      {
        kind: 'category',
        name: tb.kit6Actuators,
        categorystyle: 'kit_actuator_category',
        contents: [
          { kind: 'block', type: 'esp32_relay_module' },
          {
            kind: 'block',
            type: 'esp32_servo_angle',
            inputs: {
              ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_motor130_speed',
            inputs: {
              SPEED: { shadow: { type: 'math_number', fields: { NUM: 80 } } },
            },
          },
          { kind: 'block', type: 'esp32_motor130_stop' },
        ],
      },
      { kind: 'sep' },
      // =====================================================================
      // Dedicated Displays, Extended Industrial Sensors & Core MCU I/O
      // =====================================================================
      {
        kind: 'category',
        name: tb.adv1AgriHydro,
        categorystyle: 'adv_agri_category',
        contents: [
          { kind: 'block', type: 'esp32_soil_moisture_read' },
          { kind: 'block', type: 'esp32_water_level_read' },
          { kind: 'block', type: 'esp32_water_float_switch' },
          { kind: 'block', type: 'esp32_ph_read' },
          { kind: 'block', type: 'esp32_tds_read' },
          { kind: 'block', type: 'esp32_turbidity_read' },
          { kind: 'block', type: 'esp32_water_flow_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.adv2WeatherAir,
        categorystyle: 'adv_weather_category',
        contents: [
          { kind: 'block', type: 'esp32_bmp180_read' },
          { kind: 'block', type: 'esp32_bmp280_read' },
          { kind: 'block', type: 'esp32_bme280_read' },
          { kind: 'block', type: 'esp32_aht20_read' },
          { kind: 'block', type: 'esp32_sht3x_read' },
          { kind: 'block', type: 'esp32_mq4_methane_read' },
          { kind: 'block', type: 'esp32_mq7_co_read' },
          { kind: 'block', type: 'esp32_mq135_air_read' },
          { kind: 'block', type: 'esp32_gas_sensor_read' },
          { kind: 'block', type: 'esp32_ccs811_read' },
          { kind: 'block', type: 'esp32_dust_pm25_read' },
          { kind: 'block', type: 'esp32_pms5003_read' },
          { kind: 'block', type: 'esp32_uv_read' },
          { kind: 'block', type: 'esp32_bh1750_read' },
          { kind: 'block', type: 'esp32_raindrop_analog' },
          { kind: 'block', type: 'esp32_raindrop_digital' },
        ],
      },
      {
        kind: 'category',
        name: tb.adv3MedBio,
        categorystyle: 'adv_med_category',
        contents: [
          { kind: 'block', type: 'esp32_pulse_xd58c_read' },
          { kind: 'block', type: 'esp32_max30100_read' },
          { kind: 'block', type: 'esp32_max30102_read' },
          { kind: 'block', type: 'esp32_fingerprint_detected' },
          { kind: 'block', type: 'esp32_fingerprint_check' },
          { kind: 'block', type: 'esp32_emg_muscle_read' },
          { kind: 'block', type: 'esp32_mlx90614_read' },
        ],
      },
      {
        kind: 'category',
        name: tb.adv4RobotNav,
        categorystyle: 'adv_robot_category',
        contents: [
          { kind: 'block', type: 'esp32_mpu6050_read' },
          { kind: 'block', type: 'esp32_mpu9250_read' },
          { kind: 'block', type: 'esp32_hmc5883l_read' },
          { kind: 'block', type: 'esp32_qmc5883_read' },
          { kind: 'block', type: 'esp32_gps_read' },
          { kind: 'block', type: 'esp32_vl53l0x_read' },
          { kind: 'block', type: 'esp32_sharp_ir_read' },
          { kind: 'block', type: 'esp32_hx711_read' },
          { kind: 'block', type: 'esp32_tcs3200_read' },
          { kind: 'block', type: 'esp32_tcs34725_read' },
          { kind: 'block', type: 'esp32_apds9960_prox' },
        ],
      },
      {
        kind: 'category',
        name: tb.adv5IndPower,
        categorystyle: 'adv_ind_category',
        contents: [
          { kind: 'block', type: 'esp32_acs712_read' },
          { kind: 'block', type: 'esp32_acs712_ac_read' },
          { kind: 'block', type: 'esp32_ina219_read' },
          { kind: 'block', type: 'esp32_zmpt101b_read' },
          { kind: 'block', type: 'esp32_voltage_read' },
          { kind: 'block', type: 'esp32_lj12a3_inductive' },
          { kind: 'block', type: 'esp32_ljc18a3_capacitive' },
          { kind: 'block', type: 'esp32_radar_motion' },
          { kind: 'block', type: 'esp32_pir_motion' },
          { kind: 'block', type: 'esp32_vibration_sensor' },
          { kind: 'block', type: 'esp32_lm35_read' },
          { kind: 'block', type: 'esp32_max6675_read' },
        ],
      },
      { kind: 'sep' },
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
        name: tb.gpio,
        categorystyle: 'gpio_category',
        contents: [
          { kind: 'block', type: 'esp32_builtin_led' },
          { kind: 'block', type: 'esp32_digital_write' },
          { kind: 'block', type: 'esp32_digital_read' },
          {
            kind: 'block',
            type: 'esp32_pwm_write',
            inputs: {
              DUTY: { shadow: { type: 'math_number', fields: { NUM: 50 } } },
            },
          },
          { kind: 'block', type: 'esp32_adc_read' },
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
