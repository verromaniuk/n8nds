export function normalizeDesign(design: any) {
    const normalized = structuredClone(design);
  
    // 1. Ensure modes exist
    if (!normalized.modes || normalized.modes.length === 0) {
      const inferred = new Set<string>();
  
      for (const variable of normalized.variables ?? []) {
        Object.keys(variable.modes || {}).forEach(m => inferred.add(m));
      }
  
      normalized.modes = Array.from(inferred);
    }
  
    // 2. Normalize variables
    normalized.variables = normalized.variables.map((variable: any) => {
      const modes = Object.keys(variable.modes);
  
      // Default mode
      if (!variable.defaultMode) {
        variable.defaultMode = modes[0];
      }
  
      // Validate defaultMode
      if (!variable.modes[variable.defaultMode]) {
        throw new Error(
          `Variable "${variable.name}" has invalid defaultMode "${variable.defaultMode}"`
        );
      }
  
      // Ensure variable modes exist in design modes
      for (const mode of modes) {
        if (!normalized.modes.includes(mode)) {
          throw new Error(
            `Variable "${variable.name}" uses undefined mode "${mode}"`
          );
        }
      }
  
      return variable;
    });
  
    return normalized;
  }
  