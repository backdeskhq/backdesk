import modelsUtils from "../helpers/models";

const nameKeys = ["name", "full_name", "fullname", "display_name", "title", "label", "username", "email"];
const firstNameKeys = ["firstname", "first_name", "firstName"];
const lastNameKeys = ["lastname", "last_name", "lastName"];

const pick = (data, keys) => {
  const key = keys.find((k) => typeof data[k] === "string" && data[k].trim());
  return key ? data[key].trim() : "";
};

// Human title of an item: the reference field configured for the model, else a name-like field
// ("Grace Hopper", "grace@example.com"), else null (the page shows the model name and the ID)
export const getItemTitle = (modelSlug, itemId, data) => {
  const configured = modelsUtils.getItemHumanTitle(modelSlug, itemId, data);
  if (configured && String(configured) !== String(itemId)) {
    return String(configured);
  }
  if (!data || typeof data !== "object") {
    return null;
  }
  const fullName = [pick(data, firstNameKeys), pick(data, lastNameKeys)].filter(Boolean).join(" ");
  return fullName || pick(data, nameKeys) || null;
};
