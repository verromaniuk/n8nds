import * as AjvModule from "ajv";
import * as AjvFormatsModule from "ajv-formats";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
const Ajv = AjvModule.default ?? AjvModule;
const addFormats = AjvFormatsModule.default ?? AjvFormatsModule;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export function validateDesign(design) {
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
        const fullPath = path.join(schemasDir, file);
        const schema = JSON.parse(readFileSync(fullPath, "utf-8"));
        ajv.addSchema(schema, file);
    }
    const validate = ajv.getSchema("design.schema.json");
    if (!validate) {
        throw new Error("Design schema not found");
    }
    const valid = validate(design);
    if (!valid) {
        console.error("❌ Design validation failed:");
        console.error(validate.errors);
        throw new Error("Invalid design.json");
    }
}
