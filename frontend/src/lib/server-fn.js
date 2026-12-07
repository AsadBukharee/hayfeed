// The data functions are plain async calls to the API; this hook keeps call sites uniform.
export const useServerFn = (fn) => fn;
