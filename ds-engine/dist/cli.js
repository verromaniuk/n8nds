#!/usr/bin/env node
/* design validate   <design.json>
design normalize  <design.json>
design export     figma
design export     react-native
design diff       <a.json> <b.json> */
import { readFileSync } from "fs";
import { validateDesign } from "./intent/validate.js";
import { normalizeDesign } from "./intent/normalize.js";
const [, , command, inputPath] = process.argv;
if (!command || !inputPath) {
    console.error("Usage: design <command> <design.json>");
    process.exit(1);
}
const raw = JSON.parse(readFileSync(inputPath, "utf-8"));
switch (command) {
    case "validate":
        validateDesign(raw);
        console.log("✓ Design is valid");
        break;
    case "normalize":
        const normalized = normalizeDesign(raw);
        console.log(JSON.stringify(normalized, null, 2));
        break;
    default:
        console.error(`Unknown command: ${command}`);
        process.exit(1);
}
console.error("Usage: intent <command> <design.json>");
