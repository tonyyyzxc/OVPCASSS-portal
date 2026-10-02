import bcrypt from "bcrypt";

async function hashPassword(plainPassword) {
  const hash = await bcrypt.hash(plainPassword, 10);
  return hash;
}

async function comparePassword(plainPassword, hash) {
  const isMatch = await bcrypt.compare(plainPassword, hash);
  return isMatch;
}

export { hashPassword, comparePassword };
