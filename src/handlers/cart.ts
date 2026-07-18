import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  confirmKeyboard,
} from "../toolkit/index.js";
import { getProductById } from "../data/catalog.js";
import { saveOrder, generateOrderId } from "../data/store.js";

const composer = new Composer<Ctx>();

function getCart(ctx: Ctx) {
  return ctx.session.cart ?? [];
}

function cartTotal(cart: NonNullable<Ctx["session"]["cart"]>) {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

composer.callbackQuery(/^cart:add:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const prodId = ctx.match![1];
  const product = getProductById(prodId);
  if (!product) {
    await ctx.reply("Product not found.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]),
    });
    return;
  }
  if (product.stock_status === "out_of_stock") {
    await ctx.reply(`${product.name} is out of stock right now.`, {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]),
    });
    return;
  }

  const cart = getCart(ctx);
  const existing = cart.find((item) => item.productId === prodId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ productId: product.id, name: product.name, price: product.price, qty: 1 });
  }
  ctx.session.cart = cart;

  const buttons = [
    [inlineButton("🛒 View cart", "cart:view")],
    [inlineButton("🔎 Continue shopping", "search:start")],
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ];

  await ctx.reply(
    `✅ Added ${product.name} to your cart${existing ? ` (${existing.qty} in cart)` : ""}.`,
    { reply_markup: inlineKeyboard(buttons) },
  );
});

composer.callbackQuery("cart:view", async (ctx) => {
  await ctx.answerCallbackQuery();
  const cart = getCart(ctx);
  if (cart.length === 0) {
    await ctx.reply(
      "🛒 Your cart is empty — tap 🔍 Browse to find something you like.",
      {
        reply_markup: inlineKeyboard([
          [inlineButton("🔍 Browse", "browse:categories")],
          [inlineButton("⬅️ Back to menu", "menu:main")],
        ]),
      },
    );
    return;
  }

  const lines = cart.map((item) => `• ${item.name} × ${item.qty} — $${(item.price * item.qty).toFixed(2)}`);
  const total = cartTotal(cart);
  const buttons = cart.map((item) => [
    inlineButton(`- ${item.name}`, `cart:remove:${item.productId}`),
  ]);
  buttons.push([inlineButton(`✅ Checkout ($${total.toFixed(2)})`, "cart:checkout")]);
  buttons.push([inlineButton("⬅️ Back to menu", "menu:main")]);

  await ctx.reply(
    `🛒 *Your Cart*\n\n${lines.join("\n")}\n\n💰 Total: *$${total.toFixed(2)}*`,
    {
      parse_mode: "Markdown",
      reply_markup: inlineKeyboard(buttons),
    },
  );
});

composer.callbackQuery(/^cart:remove:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const prodId = ctx.match![1];
  let cart = getCart(ctx);
  cart = cart.filter((item) => item.productId !== prodId);
  ctx.session.cart = cart;

  if (cart.length === 0) {
    await ctx.reply(
      "🛒 Cart is empty — tap 🔍 Browse to find something you like.",
      {
        reply_markup: inlineKeyboard([
          [inlineButton("🔍 Browse", "browse:categories")],
          [inlineButton("⬅️ Back to menu", "menu:main")],
        ]),
      },
    );
    return;
  }

  const lines = cart.map((item) => `• ${item.name} × ${item.qty} — $${(item.price * item.qty).toFixed(2)}`);
  const total = cartTotal(cart);
  const buttons = cart.map((item) => [
    inlineButton(`- ${item.name}`, `cart:remove:${item.productId}`),
  ]);
  buttons.push([inlineButton(`✅ Checkout ($${total.toFixed(2)})`, "cart:checkout")]);
  buttons.push([inlineButton("⬅️ Back to menu", "menu:main")]);

  await ctx.reply(
    `🛒 *Your Cart*\n\n${lines.join("\n")}\n\n💰 Total: *$${total.toFixed(2)}*`,
    {
      parse_mode: "Markdown",
      reply_markup: inlineKeyboard(buttons),
    },
  );
});

composer.callbackQuery("cart:checkout", async (ctx) => {
  await ctx.answerCallbackQuery();
  const cart = getCart(ctx);
  if (cart.length === 0) {
    await ctx.reply("Your cart is empty.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]),
    });
    return;
  }
  ctx.session.checkoutStep = "delivery_method";
  const total = cartTotal(cart);
  await ctx.reply(
    `📦 *Checkout*\n\nHow would you like to receive your order?`,
    {
      parse_mode: "Markdown",
      reply_markup: inlineKeyboard([
        [inlineButton("🚚 Standard (free)", "checkout:delivery:standard")],
        [inlineButton("⚡ Express ($9.99)", "checkout:delivery:express")],
        [inlineButton("🏪 Store pickup (free)", "checkout:delivery:pickup")],
        [inlineButton("⬅️ Back to cart", "cart:view")],
      ]),
    },
  );
});

composer.callbackQuery(/^checkout:delivery:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const method = ctx.match![1];
  ctx.session.deliveryMethod = method;

  if (method === "pickup") {
    ctx.session.checkoutStep = "confirm_order";
    await showOrderConfirmation(ctx);
    return;
  }

  ctx.session.checkoutStep = "shipping_address";
  const methodLabel = method === "express" ? "Express delivery" : "Standard delivery";
  await ctx.reply(
    `📍 ${methodLabel} — where should we send it?\n\nType your full shipping address.`,
    {
      reply_markup: { force_reply: true, input_field_placeholder: "Street, city, zip…" },
    },
  );
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.checkoutStep !== "shipping_address") return next();
  const address = ctx.message.text.trim();
  if (address.length < 5) {
    await ctx.reply("Please enter a valid address (street, city, zip).");
    return;
  }
  ctx.session.shippingAddress = address;
  ctx.session.checkoutStep = "contact_phone";
  await ctx.reply(
    "📱 What's a good phone number for delivery updates?",
    {
      reply_markup: { force_reply: true, input_field_placeholder: "e.g. +1 555 123 4567" },
    },
  );
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.checkoutStep !== "contact_phone") return next();
  const phone = ctx.message.text.trim();
  if (phone.length < 5) {
    await ctx.reply("Please enter a valid phone number.");
    return;
  }
  ctx.session.contactPhone = phone;
  ctx.session.checkoutStep = "confirm_order";
  await showOrderConfirmation(ctx);
});

async function showOrderConfirmation(ctx: Ctx) {
  const cart = getCart(ctx);
  const total = cartTotal(cart);
  const deliveryCost = ctx.session.deliveryMethod === "express" ? 9.99 : 0;
  const grandTotal = total + deliveryCost;
  const methodLabel =
    ctx.session.deliveryMethod === "express"
      ? "⚡ Express delivery"
      : ctx.session.deliveryMethod === "pickup"
        ? "🏪 Store pickup"
        : "🚚 Standard delivery";

  const lines = cart.map((item) => `• ${item.name} × ${item.qty} — $${(item.price * item.qty).toFixed(2)}`);

  let text = `📋 *Order Summary*\n\n${lines.join("\n")}\n\n`;
  text += `💰 Subtotal: $${total.toFixed(2)}\n`;
  if (deliveryCost > 0) text += `🚚 Delivery: $${deliveryCost.toFixed(2)}\n`;
  text += `💰 Total: *$${grandTotal.toFixed(2)}*\n\n`;
  text += `📦 ${methodLabel}\n`;
  if (ctx.session.shippingAddress) text += `📍 ${ctx.session.shippingAddress}\n`;
  if (ctx.session.contactPhone) text += `📱 ${ctx.session.contactPhone}\n`;

  await ctx.reply(text, {
    parse_mode: "Markdown",
    reply_markup: confirmKeyboard("checkout:confirm", { yes: "✅ Place order", no: "❌ Cancel" }),
  });
}

composer.callbackQuery("checkout:confirm:yes", async (ctx) => {
  await ctx.answerCallbackQuery();
  const cart = getCart(ctx);
  if (cart.length === 0) {
    await ctx.reply("Cart is empty.", {
      reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]),
    });
    return;
  }

  const total = cartTotal(cart);
  const deliveryCost = ctx.session.deliveryMethod === "express" ? 9.99 : 0;
  const grandTotal = total + deliveryCost;

  const orderId = generateOrderId();
  const order = {
    id: orderId,
    userId: ctx.from?.id ?? 0,
    userName: [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(" ") || "User",
    items: [...cart],
    total: grandTotal,
    delivery_method: ctx.session.deliveryMethod ?? "standard",
    address: ctx.session.shippingAddress ?? "Store pickup",
    phone: ctx.session.contactPhone ?? "",
    notes: "",
    timestamp: Date.now(),
    status: "pending" as const,
  };

  await saveOrder(order);

  ctx.session.cart = [];
  ctx.session.checkoutStep = undefined;
  ctx.session.shippingAddress = undefined;
  ctx.session.contactPhone = undefined;
  ctx.session.deliveryMethod = undefined;

  const adminGroupId = ctx.session.adminGroupId;
  if (adminGroupId) {
    try {
      const itemLines = order.items.map(
        (i) => `  • ${i.name} × ${i.qty} — $${(i.price * i.qty).toFixed(2)}`,
      );
      await ctx.api.sendMessage(
        adminGroupId,
        `📦 *New Order*\n\n` +
          `Order: \`${order.id}\`\n` +
          `From: ${order.userName} (${order.userId})\n\n` +
          `${itemLines.join("\n")}\n\n` +
          `💰 Total: $${order.total.toFixed(2)}\n` +
          `📦 ${order.delivery_method}\n` +
          `📍 ${order.address}\n` +
          `📱 ${order.phone}\n\n` +
          `Status: pending`,
        {
          parse_mode: "Markdown",
          reply_markup: inlineKeyboard([
            [inlineButton("✅ Mark confirmed", `admin:confirm:${orderId}`)],
          ]),
        },
      );
    } catch {
      // Admin group may not be set or bot not in group — non-fatal
    }
  }

  await ctx.reply(
    `✅ Order placed!\n\nYour order *${orderId}* is confirmed.\nWe'll notify you when it ships.`,
    {
      parse_mode: "Markdown",
      reply_markup: inlineKeyboard([
        [inlineButton("📦 My Orders", "orders:view")],
        [inlineButton("⬅️ Back to menu", "menu:main")],
      ]),
    },
  );
});

composer.callbackQuery("checkout:confirm:no", async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.checkoutStep = undefined;
  ctx.session.shippingAddress = undefined;
  ctx.session.contactPhone = undefined;
  ctx.session.deliveryMethod = undefined;
  await ctx.reply("Checkout cancelled. Your cart is still saved.", {
    reply_markup: inlineKeyboard([
      [inlineButton("🛒 View cart", "cart:view")],
      [inlineButton("⬅️ Back to menu", "menu:main")],
    ]),
  });
});

export default composer;
