import * as Blockly from 'blockly';
import { getActiveBoard } from '../../boards';
import { getTranslations } from '../../i18n';
import { registerMarketSensorBlocks } from './sensors';
import { registerExtraMarketSensorBlocks } from './sensorsExtra';
import { registerDisplayBlocks } from './displays';
import { registerSensorKit42Blocks } from './sensorKit42';
import { registerAdvancedSensorBlocks } from './sensorsAdvanced';

let blocksRegistered = false;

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

export function registerEsp32Blocks(): void {
  if (blocksRegistered) return;
  blocksRegistered = true;

  // 1. Lifecycle
  Blockly.Blocks['esp32_on_start'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.onStart);
      this.appendStatementInput('DO').setCheck(null);
      this.setStyle('lifecycle_blocks');
      this.setTooltip(t.onStartTip);
    },
  };

  Blockly.Blocks['esp32_forever'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.forever);
      this.appendStatementInput('DO').setCheck(null);
      this.setPreviousStatement(true, null);
      this.setStyle('lifecycle_blocks');
      this.setTooltip(t.foreverTip);
    },
  };

  // 2. GPIO & LED
  Blockly.Blocks['esp32_builtin_led'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.builtinLed)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.ledOn, 'ON'],
              [b.ledOff, 'OFF'],
            ];
          }),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('gpio_blocks');
      this.setTooltip(t.builtinLedTip);
    },
  };

  Blockly.Blocks['esp32_digital_write'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.digitalWritePin)
        .appendField(digitalOutPinField(), 'PIN')
        .appendField(t.digitalWriteLevel)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.levelHigh, '1'],
              [b.levelLow, '0'],
            ];
          }),
          'LEVEL',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('gpio_blocks');
      this.setTooltip(t.digitalWriteTip);
    },
  };

  Blockly.Blocks['esp32_digital_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.digitalReadPin)
        .appendField(digitalInPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('gpio_blocks');
      this.setTooltip(t.digitalReadTip);
    },
  };

  Blockly.Blocks['esp32_button_pressed'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.buttonPin)
        .appendField(digitalInPinField(), 'PIN')
        .appendField(t.buttonPressed);
      this.setOutput(true, 'Boolean');
      this.setStyle('gpio_blocks');
      this.setTooltip(t.buttonTip);
    },
  };

  // 3. PWM, Servo & ADC
  Blockly.Blocks['esp32_pwm_write'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('DUTY')
        .setCheck('Number')
        .appendField(t.pwmPin)
        .appendField(pwmPinField(), 'PIN')
        .appendField(t.pwmDuty);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('pwm_blocks');
      this.setTooltip(t.pwmTip);
    },
  };

  Blockly.Blocks['esp32_servo_angle'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('ANGLE')
        .setCheck('Number')
        .appendField(t.servoPin)
        .appendField(pwmPinField(), 'PIN')
        .appendField(t.servoAngle);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('pwm_blocks');
      this.setTooltip(t.servoTip);
    },
  };

  Blockly.Blocks['esp32_adc_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.adcPin)
        .appendField(adcPinField(), 'PIN')
        .appendField(t.adcMode)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.adcRaw, 'RAW'],
              [b.adcPercent, 'PERCENT'],
            ];
          }),
          'MODE',
        );
      this.setOutput(true, 'Number');
      this.setStyle('pwm_blocks');
      this.setTooltip(t.adcTip);
    },
  };

  // 4. Sensors
  Blockly.Blocks['esp32_dht_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.dhtRead)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.dhtTemp, 'TEMP'],
              [b.dhtHum, 'HUM'],
            ];
          }),
          'METRIC',
        )
        .appendField(t.dhtFrom)
        .appendField(
          new Blockly.FieldDropdown([
            ['DHT11 / XHT11', 'DHT11'],
            ['DHT22 / AM2302', 'DHT22'],
          ]),
          'SENSOR',
        )
        .appendField(t.dhtPin)
        .appendField(digitalOutPinField(), 'PIN');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.dhtTip);
    },
  };

  Blockly.Blocks['esp32_ultrasonic_read'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.ultrasonicLabel)
        .appendField(digitalOutPinField(), 'TRIG')
        .appendField('Echo')
        .appendField(digitalInPinField(), 'ECHO');
      this.setOutput(true, 'Number');
      this.setStyle('sensor_blocks');
      this.setTooltip(t.ultrasonicTip);
    },
  };

  // 5. Timing & Serial
  Blockly.Blocks['esp32_sleep_s'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('SEC').setCheck('Number').appendField(t.sleepPrefix);
      this.appendDummyInput().appendField(t.sleepSecUnit);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('timing_blocks');
      this.setTooltip(t.sleepSecTip);
    },
  };

  Blockly.Blocks['esp32_sleep_ms'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('MS').setCheck('Number').appendField(t.sleepPrefix);
      this.appendDummyInput().appendField(t.sleepMsUnit);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('timing_blocks');
      this.setTooltip(t.sleepMsTip);
    },
  };

  Blockly.Blocks['esp32_serial_print'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('TEXT').appendField(t.serialPrint);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('timing_blocks');
      this.setTooltip(t.serialPrintTip);
    },
  };

  // 6. Wi-Fi
  Blockly.Blocks['esp32_wifi_connect'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('SSID').setCheck('String').appendField(t.wifiConnectSsid);
      this.appendValueInput('PASS').setCheck('String').appendField(t.wifiConnectPass);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('wifi_blocks');
      this.setTooltip(t.wifiConnectTip);
    },
  };

  Blockly.Blocks['esp32_wifi_is_connected'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.wifiIsConnected);
      this.setOutput(true, 'Boolean');
      this.setStyle('wifi_blocks');
      this.setTooltip(t.wifiIsConnectedTip);
    },
  };

  Blockly.Blocks['esp32_wifi_ip'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.wifiIp);
      this.setOutput(true, 'String');
      this.setStyle('wifi_blocks');
      this.setTooltip(t.wifiIpTip);
    },
  };

  Blockly.Blocks['esp32_wifi_start_ap'] = {
    init(this: Blockly.Block) {
      const isEn = getTranslations().header.connectUsb === 'Connect USB';
      this.appendValueInput('SSID')
        .setCheck('String')
        .appendField(isEn ? 'Start ESP32 Hotspot SSID' : 'ESP32 tự phát Wi-Fi riêng tên');
      this.appendValueInput('PASS')
        .setCheck('String')
        .appendField(isEn ? 'password (≥8 chars)' : 'mật khẩu (≥8 ký tự)');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('wifi_blocks');
      this.setTooltip(
        isEn
          ? 'Broadcast an independent Wi-Fi Access Point directly from ESP32 at 192.168.4.1 (no external router required).'
          : 'Phát mạng Wi-Fi độc lập trực tiếp từ ESP32 tại địa chỉ IP cố định 192.168.4.1 (không cần Router ngoài).',
      );
    },
  };

  registerMarketSensorBlocks();
  registerExtraMarketSensorBlocks();
  registerDisplayBlocks();
  registerSensorKit42Blocks();
  registerAdvancedSensorBlocks();
}
