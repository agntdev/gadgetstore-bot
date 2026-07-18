import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getOrder, updateOrderStatus } from "../data/store.js";

const composer = new Composer<Ctx>();

composer.callbackQuery(/^admin:confirm:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const orderId = ctx.match![1];
  await updateOrderStatus(orderId, "confirmed");

  await ctx.editMessageText(
    `✅ Order ${orderId} confirmed.`,
    { reply_markup: inlineKeyboard([]) },
  );

  const order = await getOrder(orderId);
  if (order) {
    try {
      await ctx.api.sendMessage(
        order.userId,
        `✅ Your order *${orderId}* has been confirmed!\nWe're preparing it now.`,
        { parse_mode: "Markdown" },
      );
    } catch {
      // User may have blocked the bot — non-fatal
    }
  }
});

composer.callbackQuery(/^admin:ship:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const orderId = ctx.match![1];
  await updateOrderStatus(orderId, "shipped");

  const order = await getOrder(orderId);
  if (order) {
    try {
      await ctx.api.sendMessage(
        order.userId,
        `🚚 Your order *${orderId}* has shipped! Track it with your order number.`,
        { parse_mode: "Markdown" },
      );
    } catch {
      // User may have blocked the bot — non-fatal
    }
  }
});

export default composer;
