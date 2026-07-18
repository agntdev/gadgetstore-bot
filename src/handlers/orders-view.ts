import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getUserOrders } from "../data/store.js";

const composer = new Composer<Ctx>();

const STATUS_LABELS: Record<string, string> = {
  pending: "⏳ Pending",
  confirmed: "✅ Confirmed",
  shipped: "🚚 Shipped",
  delivered: "📬 Delivered",
};

composer.callbackQuery("orders:view", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId) {
    await ctx.reply("Couldn't load your orders.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]),
    });
    return;
  }
  const orders = await getUserOrders(userId);
  if (orders.length === 0) {
    await ctx.reply(
      "📦 No orders yet — tap 🔍 Browse to find something you like.",
      {
        reply_markup: inlineKeyboard([
          [inlineButton("🔍 Browse", "browse:categories")],
          [inlineButton("⬅️ Back to menu", "menu:main")],
        ]),
      },
    );
    return;
  }

  const buttons = orders.slice(0, 10).map((o) => [
    inlineButton(
      `${STATUS_LABELS[o.status] ?? o.status} — ${o.id}`,
      `order:${o.id}`,
    ),
  ]);
  buttons.push([inlineButton("⬅️ Back to menu", "menu:main")]);

  await ctx.reply(
    `📦 *Your Orders*\n\nYou have ${orders.length} order${orders.length !== 1 ? "s" : ""}.`,
    {
      parse_mode: "Markdown",
      reply_markup: inlineKeyboard(buttons),
    },
  );
});

composer.callbackQuery(/^order:ORD-(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const orderId = `ORD-${ctx.match![1]}`;
  const userId = ctx.from?.id;
  if (!userId) return;

  const orders = await getUserOrders(userId);
  const order = orders.find((o) => o.id === orderId);
  if (!order) {
    await ctx.reply("Order not found.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to orders", "orders:view")]]),
    });
    return;
  }

  const lines = order.items.map(
    (i) => `• ${i.name} × ${i.qty} — $${(i.price * i.qty).toFixed(2)}`,
  );

  const text =
    `📋 *Order ${order.id}*\n\n` +
    `${lines.join("\n")}\n\n` +
    `💰 Total: *$${order.total.toFixed(2)}*\n` +
    `📦 ${order.delivery_method}\n` +
    `📍 ${order.address}\n` +
    `📱 ${order.phone}\n\n` +
    `Status: *${STATUS_LABELS[order.status] ?? order.status}*\n` +
    `📅 ${new Date(order.timestamp).toLocaleDateString()}`;

  await ctx.reply(text, {
    parse_mode: "Markdown",
    reply_markup: inlineKeyboard([
      [inlineButton("⬅️ Back to orders", "orders:view")],
      [inlineButton("⬅️ Back to menu", "menu:main")],
    ]),
  });
});

export default composer;
