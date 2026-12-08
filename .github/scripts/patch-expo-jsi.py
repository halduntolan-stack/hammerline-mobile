from pathlib import Path

file = Path('node_modules/expo-modules-jsi/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift')
source = file.read_text()
old_let = '    nonisolated(unsafe) let slot = buffer.baseAddress!'
new_let = '''    let slot = buffer.baseAddress!
    // Work around https://github.com/expo/expo/pull/54073 for Xcode 26.2 / Swift 6.2.
    let slotPointer = UncheckedSendable(slot)'''
if old_let in source and 'let slotPointer = UncheckedSendable(slot)' not in source:
    source = source.replace(old_let, new_let, 1)
source = source.replace('try encode(JavaScriptValue.Slot(slot), runtime)',
                        'try encode(JavaScriptValue.Slot(slotPointer.value), runtime)')
file.write_text(source)
print('patched ExpoModulesJSI JavaScriptObject.swift')
