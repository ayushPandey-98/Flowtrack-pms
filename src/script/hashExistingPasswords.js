import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { connectDB } from "../config/db.js";
import User from "../models/userModel.js";
dotenv.config();

const hashPasswords = async () => {
  try {
    await connectDB();

    const users = await User.find();

    let updated = 0;

    for (const user of users) {
      // Skip if already hashed
      if (
        user.password.startsWith("$2a$") ||
        user.password.startsWith("$2b$") ||
        user.password.startsWith("$2y$")
      ) {
        console.log(`⏭ Skipped: ${user.name}`);
        continue;
      }

      user.password = await bcrypt.hash(user.password, 10);
      await user.save();

      updated++;
      console.log(`✅ Updated: ${user.name}`);
    }

    console.log(`\n🎉 Done! ${updated} users updated.`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

hashPasswords();
