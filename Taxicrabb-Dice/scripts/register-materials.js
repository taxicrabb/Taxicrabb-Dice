import { BuiltinDesigns } from "../materials/BuiltinDesigns.js";

Hooks.once("diceSoNiceReady", (dice3d) => {
    const registrations = BuiltinDesigns.DESIGNS.map((Design) => dice3d.addMaterial(Design.create()));
    Promise.all(registrations).catch((error) => {
        console.error("Taxicrabb Dice could not finish registering its custom materials.", error);
    });
});
