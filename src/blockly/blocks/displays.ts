import * as Blockly from 'blockly';
import { getTranslations } from '../../i18n';

export function registerDisplayBlocks(): void {
  // --- OLED SSD1306 (I2C) ---
  Blockly.Blocks['esp32_oled_init'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.oledInitLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['128 x 64', '128x64'],
            ['128 x 32', '128x32'],
          ]),
          'SIZE',
        )
        .appendField(t.oledAddrLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['0x3C', '0x3C'],
            ['0x3D', '0x3D'],
          ]),
          'ADDR',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledInitTip);
    },
  };

  Blockly.Blocks['esp32_oled_text'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('TEXT').appendField(t.oledTextLabel);
      this.appendValueInput('X').setCheck('Number').appendField('X');
      this.appendValueInput('Y').setCheck('Number').appendField('Y');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledTextTip);
    },
  };

  Blockly.Blocks['esp32_oled_shape'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.oledShapeDraw)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.oledShapeLine, 'LINE'],
              [b.oledShapeRect, 'RECT'],
              [b.oledShapeFillRect, 'FILL_RECT'],
            ];
          }),
          'SHAPE',
        );
      this.appendValueInput('X1').setCheck('Number').appendField('X');
      this.appendValueInput('Y1').setCheck('Number').appendField('Y');
      this.appendValueInput('X2').setCheck('Number').appendField('W/X2');
      this.appendValueInput('Y2').setCheck('Number').appendField('H/Y2');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledShapeTip);
    },
  };

  Blockly.Blocks['esp32_oled_clear'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.oledClearLabel);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledClearTip);
    },
  };

  Blockly.Blocks['esp32_oled_invert'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.oledInvertLabel)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.oledNormal, '0'],
              [b.oledInverted, '1'],
            ];
          }),
          'INV',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('oled_blocks');
      this.setTooltip(t.oledInvertTip);
    },
  };

  // --- LCD 1602 / 2004 (I2C PCF8574) ---
  Blockly.Blocks['esp32_lcd_init'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.lcdInitLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['16 x 2 (LCD1602)', '16x2'],
            ['20 x 4 (LCD2004)', '20x4'],
          ]),
          'SIZE',
        )
        .appendField(t.lcdAddrLabel)
        .appendField(
          new Blockly.FieldDropdown([
            ['0x27', '0x27'],
            ['0x3F', '0x3F'],
          ]),
          'ADDR',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdInitTip);
    },
  };

  Blockly.Blocks['esp32_lcd_print'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendValueInput('TEXT').appendField(t.lcdPrintLabel);
      this.appendValueInput('ROW').setCheck('Number').appendField(t.lcdRowLabel);
      this.appendValueInput('COL').setCheck('Number').appendField(t.lcdColLabel);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdPrintTip);
    },
  };

  Blockly.Blocks['esp32_lcd_clear'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput().appendField(t.lcdClearLabel);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdClearTip);
    },
  };

  Blockly.Blocks['esp32_lcd_backlight'] = {
    init(this: Blockly.Block) {
      const t = getTranslations().blocks;
      this.appendDummyInput()
        .appendField(t.lcdBacklightLabel)
        .appendField(
          new Blockly.FieldDropdown(() => {
            const b = getTranslations().blocks;
            return [
              [b.ledOn, '1'],
              [b.ledOff, '0'],
            ];
          }),
          'STATE',
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('lcd_blocks');
      this.setTooltip(t.lcdBacklightTip);
    },
  };
}
