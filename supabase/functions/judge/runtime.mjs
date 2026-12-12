import variant from 'npm:@jitl/quickjs-singlefile-cjs-release-sync@0.32.0';
import { newQuickJSWASMModuleFromVariant } from 'npm:quickjs-emscripten-core@0.32.0';

const modulePromise = newQuickJSWASMModuleFromVariant(variant);
export async function execute(source, input, k) {
  if (typeof source !== 'string' || source.length > 32000) throw Error('Program exceeds 32 KB');
  const module = await modulePromise;
  const vm = module.newContext();
  const deadline = performance.now() + 200;
  vm.runtime.setMemoryLimit(8 * 1024 * 1024);
  vm.runtime.setMaxStackSize(128 * 1024);
  vm.runtime.setInterruptHandler(() => performance.now() > deadline);
  try {
    const compiled = vm.evalCode(source, 'solution.js', {type:'global'});
    if (compiled.error) {
      compiled.error.dispose();
      throw Error(performance.now() >= deadline ? 'Timeout' : 'Program initialization or syntax error');
    }
    compiled.value.dispose();
    const result = vm.evalCode('solve(' + JSON.stringify(input) + ',' + JSON.stringify(k) + ')');
    if (result.error) {
      result.error.dispose();
      throw Error(performance.now() >= deadline ? 'Timeout' : 'Runtime error');
    }
    try {
      if (vm.typeof(result.value) === 'number') {
        const value = vm.getNumber(result.value);
        if (Number.isFinite(value)) return value;
      }
      if (vm.typeof(result.value) === 'string') {
        const len = vm.getProp(result.value,'length');
        const length = vm.getNumber(len);
        len.dispose();
        if (length <= 1024) return vm.getString(result.value);
      }
      throw Error('Return a finite number or a string of at most 1024 characters');
    } finally { result.value.dispose(); }
  } finally { vm.dispose(); }
}



