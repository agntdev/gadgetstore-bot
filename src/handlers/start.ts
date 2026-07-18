import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  mainMenuKeyboard,
  registerMainMenuItem,
} from "../toolkit/index.js";

registerMainMenuItem({ label: "🔍 Browse", data: "browse:categories", order: 10 });
registerMainMenuItem({ label: "🔎 Search", data: "search:start", order: 20 });
registerMainMenuItem({ label: "🛒 Cart", data: "cart:view", order: 30 });
registerMainMenuItem({ label: "📦 Orders", data: "orders:view", order: 40 });

const WELCOME = "👋 Welcome to GadgetStore! Tap a button below to get started.";

const composer = new Composer<Ctx>();

composer.command("start", async (ctx) => {
  await ctx.reply(WELCOME, { reply_markup: mainMenuKeyboard() });
});

composer.callbackQuery("menu:main", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(WELCOME, { reply_markup: mainMenuKeyboard() });
});

export default composer;
