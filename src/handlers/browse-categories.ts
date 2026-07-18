import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  paginate,
} from "../toolkit/index.js";
import {
  categories,
  getProductsByCategory,
  getCategoryById,
  getProductById,
} from "../data/catalog.js";

const PRODUCTS_PER_PAGE = 5;

const composer = new Composer<Ctx>();

function categoryListKeyboard() {
  return inlineKeyboard([
    ...categories.map((cat) => [
      inlineButton(cat.name, `browse:cat:${cat.id}`),
    ]),
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);
}

composer.callbackQuery("browse:categories", async (ctx) => {
  await ctx.answerCallbackQuery();
  const lines = categories.map((c) => `• ${c.name} — ${c.description}`);
  await ctx.reply(
    "🏷️ Pick a category to browse:",
    { reply_markup: categoryListKeyboard() },
  );
});

composer.callbackQuery(/^browse:cat:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const catId = ctx.match![1];
  const category = getCategoryById(catId);
  if (!category) {
    await ctx.reply("Category not found. Try again.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to categories", "browse:categories")]]),
    });
    return;
  }
  const prods = getProductsByCategory(catId);
  if (prods.length === 0) {
    await ctx.reply(`${category.name} — no products yet.`, {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to categories", "browse:categories")]]),
    });
    return;
  }
  const { pageItems, controls, page, totalPages } = paginate(prods, {
    page: 0,
    perPage: PRODUCTS_PER_PAGE,
    callbackPrefix: `bpage:${catId}`,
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
    [inlineButton("⬅️ Back to categories", "browse:categories")],
  ]);

  const pageLabel = totalPages > 1 ? ` (page ${page + 1}/${totalPages})` : "";
  await ctx.reply(
    `📦 ${category.name}${pageLabel}`,
    { reply_markup: keyboard },
  );
});

composer.callbackQuery(/^bpage:([^:]+):next:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const catId = ctx.match![1];
  const page = parseInt(ctx.match![2], 10);
  const category = getCategoryById(catId);
  if (!category) return;

  const prods = getProductsByCategory(catId);
  const { pageItems, controls, page: actualPage, totalPages } = paginate(prods, {
    page,
    perPage: PRODUCTS_PER_PAGE,
    callbackPrefix: `bpage:${catId}`,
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
    [inlineButton("⬅️ Back to categories", "browse:categories")],
  ]);

  await ctx.editMessageText(
    `📦 ${category.name} (page ${actualPage + 1}/${totalPages})`,
    { reply_markup: keyboard },
  );
});

composer.callbackQuery(/^bpage:([^:]+):prev:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const catId = ctx.match![1];
  const page = parseInt(ctx.match![2], 10);
  const category = getCategoryById(catId);
  if (!category) return;

  const prods = getProductsByCategory(catId);
  const { pageItems, controls, page: actualPage, totalPages } = paginate(prods, {
    page,
    perPage: PRODUCTS_PER_PAGE,
    callbackPrefix: `bpage:${catId}`,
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
    [inlineButton("⬅️ Back to categories", "browse:categories")],
  ]);

  await ctx.editMessageText(
    `📦 ${category.name} (page ${actualPage + 1}/${totalPages})`,
    { reply_markup: keyboard },
  );
});

composer.callbackQuery(/^browse:prod:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const prodId = ctx.match![1];
  const product = getProductById(prodId);
  if (!product) {
    await ctx.reply("Product not found.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to categories", "browse:categories")]]),
    });
    return;
  }

  const stockLabel =
    product.stock_status === "in_stock"
      ? "✅ In stock"
      : product.stock_status === "limited"
        ? "⚠️ Limited stock"
        : "❌ Out of stock";

  const buttons = [];
  if (product.stock_status !== "out_of_stock") {
    buttons.push([inlineButton("🛒 Add to cart", `cart:add:${product.id}`)]);
  }
  buttons.push([inlineButton("⬅️ Back to products", `browse:cat:${product.category}`)]);

  await ctx.reply(
    `*${product.name}*\n\n${product.description}\n\n💰 $${product.price.toFixed(2)}\n📦 ${stockLabel}`,
    {
      parse_mode: "Markdown",
      reply_markup: inlineKeyboard(buttons),
    },
  );
});

export default composer;
