import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  paginate,
} from "../toolkit/index.js";
import { searchProducts, getProductById } from "../data/catalog.js";

const RESULTS_PER_PAGE = 5;

const composer = new Composer<Ctx>();

composer.callbackQuery("search:start", async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = "awaiting_search";
  await ctx.reply(
    "🔎 What are you looking for? Type a keyword to search our catalog.",
    {
      reply_markup: { force_reply: true, input_field_placeholder: "e.g. headphones, laptop…" },
    },
  );
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.step !== "awaiting_search") return next();
  const query = ctx.message.text.trim();
  if (query.length < 2) {
    await ctx.reply("Try at least 2 characters — what are you looking for?");
    return;
  }
  ctx.session.step = undefined;
  ctx.session.searchQuery = query;
  const results = searchProducts(query);
  if (results.length === 0) {
    await ctx.reply(
      `No results for "${query}". Try different words or browse categories.`,
      {
        reply_markup: inlineKeyboard([
          [inlineButton("🔍 Search again", "search:start")],
          [inlineButton("⬅️ Back to menu", "menu:main")],
        ]),
      },
    );
    return;
  }
  const { pageItems, controls, page, totalPages } = paginate(results, {
    page: 0,
    perPage: RESULTS_PER_PAGE,
    callbackPrefix: "sresults",
  });
  const rows = pageItems.map((p) => [
    inlineButton(
      `${p.stock_status === "out_of_stock" ? "❌ " : ""}${p.name} — $${p.price.toFixed(2)}`,
      `browse:prod:${p.id}`,
    ),
  ]);
  const keyboard = inlineKeyboard([
    ...rows,
    ...controls.inline_keyboard,
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);
  const pageLabel = totalPages > 1 ? ` (page ${page + 1}/${totalPages})` : "";
  await ctx.reply(
    `🔎 ${results.length} result${results.length !== 1 ? "s" : ""} for "${query}"${pageLabel}`,
    { reply_markup: keyboard },
  );
});

composer.callbackQuery(/^sresults:next:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const page = parseInt(ctx.match![1], 10);
  const query = ctx.session.searchQuery ?? "";
  const results = searchProducts(query);
  const { pageItems, controls, page: actualPage, totalPages } = paginate(results, {
    page,
    perPage: RESULTS_PER_PAGE,
    callbackPrefix: "sresults",
  });
  const rows = pageItems.map((p) => [
    inlineButton(
      `${p.stock_status === "out_of_stock" ? "❌ " : ""}${p.name} — $${p.price.toFixed(2)}`,
      `browse:prod:${p.id}`,
    ),
  ]);
  const keyboard = inlineKeyboard([
    ...rows,
    ...controls.inline_keyboard,
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);
  await ctx.editMessageText(
    `🔎 ${results.length} result${results.length !== 1 ? "s" : ""} for "${query}" (page ${actualPage + 1}/${totalPages})`,
    { reply_markup: keyboard },
  );
});

composer.callbackQuery(/^sresults:prev:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const page = parseInt(ctx.match![1], 10);
  const query = ctx.session.searchQuery ?? "";
  const results = searchProducts(query);
  const { pageItems, controls, page: actualPage, totalPages } = paginate(results, {
    page,
    perPage: RESULTS_PER_PAGE,
    callbackPrefix: "sresults",
  });
  const rows = pageItems.map((p) => [
    inlineButton(
      `${p.stock_status === "out_of_stock" ? "❌ " : ""}${p.name} — $${p.price.toFixed(2)}`,
      `browse:prod:${p.id}`,
    ),
  ]);
  const keyboard = inlineKeyboard([
    ...rows,
    ...controls.inline_keyboard,
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);
  await ctx.editMessageText(
    `🔎 ${results.length} result${results.length !== 1 ? "s" : ""} for "${query}" (page ${actualPage + 1}/${totalPages})`,
    { reply_markup: keyboard },
  );
});

export default composer;
