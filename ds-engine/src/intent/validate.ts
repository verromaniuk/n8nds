import * as AjvModule from "ajv";
import * as AjvFormatsModule from "ajv-formats";
import { readFileSync } from "fs";
import path from "path";

const Ajv = (AjvModule as any).default ?? AjvModule;
const addFormats = (AjvFormatsModule as any).default ?? AjvFormatsModule;

/* -------------------------------------------------
   Error helpers
-------------------------------------------------- */

export class ValidationError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function fail(code: string, message: string): never {
  throw new ValidationError(code, message);
}

/* -------------------------------------------------
   Schema (shape-only) validation
-------------------------------------------------- */

function validateSchemaShape(design: unknown) {
  const ajv = new Ajv({
    allErrors: true,
    strict: true,
    allowUnionTypes: true
  });

  addFormats(ajv);

  const schemasDir = path.resolve(process.cwd(), "src/schemas");

  const schemaFiles = [
    "design.schema.json",
    "variable.intent.schema.json",
    "component.intent.schema.json",
    "frame.intent.schema.json"
  ];

  for (const file of schemaFiles) {
    const schema = JSON.parse(
      readFileSync(path.join(schemasDir, file), "utf-8")
    );
    ajv.addSchema(schema, file);
  }

  const validate = ajv.getSchema("design.schema.json");
  if (!validate) {
    throw new Error("Design schema not found");
  }

  const valid = validate(design);
  if (!valid) {
    console.error(validate.errors);
    fail("S001", "Design JSON does not match schema shape");
  }
}

/* -------------------------------------------------
   Validation profiles
-------------------------------------------------- */

type ValidationProfile =
  | "draft"
  | "export:figma"
  | "export:react-native";

/* -------------------------------------------------
   Profile: draft (very permissive)
-------------------------------------------------- */

function validateDraft(design: any) {
  if (!design || typeof design !== "object") {
    fail("D001", "Design file is empty or not an object");
  }

  if (design.variables && !Array.isArray(design.variables)) {
    fail("D004", "`variables` must be an array if present");
  }

  if (design.components && !Array.isArray(design.components)) {
    fail("D002", "`components` must be an array if present");
  }

  if (design.frames && !Array.isArray(design.frames)) {
    fail("D003", "`frames` must be an array if present");
  }
}

/* -------------------------------------------------
   Shared semantic checks
-------------------------------------------------- */

function validateVariables(design: any) {
  (design.variables ?? []).forEach((v: any, i: number) => {
    if (!v.name) {
      fail("V001", `Variable[${i}] is missing 'name'`);
    }

    if (v.modes && typeof v.modes !== "object") {
      fail("V002", `Variable "${v.name}" modes must be an object`);
    }

    if (v.modes) {
      for (const [mode, value] of Object.entries(v.modes)) {
        const t = typeof value;
        if (!["string", "number", "boolean"].includes(t)) {
          fail(
            "V003",
            `Variable "${v.name}" mode "${mode}" has invalid value type`
          );
        }
      }
    }
  });
}

function validateComponents(design: any) {
  const names = new Set<string>();

  (design.components ?? []).forEach((c: any, i: number) => {
    if (!c.name) {
      fail("C001", `Component[${i}] is missing 'name'`);
    }

    if (names.has(c.name)) {
      fail("C007", `Duplicate component name "${c.name}"`);
    }

    names.add(c.name);

    if (c.structure?.layout?.direction &&
        !["row", "column"].includes(c.structure.layout.direction)) {
      fail(
        "C004",
        `Component "${c.name}" has invalid layout direction`
      );
    }

    if (c.structure?.slots) {
      for (const [slotName, slot] of Object.entries(c.structure.slots)) {
        if (slot && !(slot as any).type) {
          fail(
            "C005",
            `Component "${c.name}" slot "${slotName}" is missing 'type'`
          );
        }
      }
    }
  });
}

function validateFrames(design: any) {
  const componentNames = new Set(
    (design.components ?? []).map((c: any) => c.name)
  );

  (design.frames ?? []).forEach((f: any, i: number) => {
    if (!f.name) {
      fail("F001", `Frame[${i}] is missing 'name'`);
    }

    if (f.children && !Array.isArray(f.children)) {
      fail("F002", `Frame "${f.name}" children must be an array`);
    }

    (f.children ?? []).forEach((child: any, j: number) => {
      if (!child.component) {
        fail(
          "F003",
          `Frame "${f.name}" child[${j}] is missing 'component'`
        );
      }

      if (!componentNames.has(child.component)) {
        fail(
          "F004",
          `Frame "${f.name}" references unknown component "${child.component}"`
        );
      }

      if (child.intent && typeof child.intent !== "object") {
        fail(
          "I001",
          `Frame "${f.name}" child[${j}] intent must be an object`
        );
      }
    });
  });
}

/* -------------------------------------------------
   Export-specific profiles
-------------------------------------------------- */

function validateForFigma(design: any) {
  validateVariables(design);
  validateComponents(design);
  validateFrames(design);

  (design.components ?? []).forEach((c: any) => {
    if (!c.structure) {
      fail(
        "FG003",
        `Component "${c.name}" has no structure (required for Figma export)`
      );
    }
  });
}

function validateForReactNative(design: any) {
  validateVariables(design);
  validateComponents(design);
  validateFrames(design);
}

/* -------------------------------------------------
   Public API
-------------------------------------------------- */

export function validateDesign(
  design: unknown,
  profile: ValidationProfile = "draft"
) {
  validateSchemaShape(design);

  const d = design as any;

  validateDraft(d);

  if (profile === "export:figma") {
    validateForFigma(d);
  }

  if (profile === "export:react-native") {
    validateForReactNative(d);
  }
}
