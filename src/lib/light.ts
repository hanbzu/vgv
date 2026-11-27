export type Light = "red" | "yellow" | "green";

/** Returns the colour that follows the given one in a traffic light cycle */
export function nextLight(light: Light): Light {
  if (light === "red") return "green";
  if (light === "green") return "yellow";
  return "red";
}
