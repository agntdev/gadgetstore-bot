import type { RedisLike } from "../toolkit/session/redis.js";

export interface Order {
  id: string;
  userId: number;
  userName: string;
  items: Array<{ productId: string; name: string; price: number; qty: number }>;
  total: number;
  delivery_method: string;
  address: string;
  phone: string;
  notes: string;
  timestamp: number;
  status: "pending" | "confirmed" | "shipped" | "delivered";
}

function memoryStore(): Map<string, string> {
  return new Map();
}

let mem = memoryStore();

function getOrderKey(id: string): string {
  return `order:${id}`;
}

function getUserOrdersKey(userId: number): string {
  return `user_orders:${userId}`;
}

let redisClient: RedisLike | null = null;
let resolveRedis: (() => RedisLike) | null = null;

export function initOrderStore(redis?: RedisLike, redisFactory?: () => RedisLike): void {
  if (redis) {
    redisClient = redis;
  } else if (redisFactory) {
    resolveRedis = redisFactory;
  }
}

function getClient(): RedisLike | null {
  if (redisClient) return redisClient;
  if (resolveRedis) {
    redisClient = resolveRedis();
    return redisClient;
  }
  return null;
}

export async function saveOrder(order: Order): Promise<void> {
  const client = getClient();
  const data = JSON.stringify(order);
  if (client) {
    await client.set(getOrderKey(order.id), data);
    const existing = await client.get(getUserOrdersKey(order.userId));
    const ids: string[] = existing ? JSON.parse(existing) : [];
    ids.push(order.id);
    await client.set(getUserOrdersKey(order.userId), JSON.stringify(ids));
  } else {
    mem.set(getOrderKey(order.id), data);
    const existing = mem.get(getUserOrdersKey(order.userId));
    const ids: string[] = existing ? JSON.parse(existing) : [];
    ids.push(order.id);
    mem.set(getUserOrdersKey(order.userId), JSON.stringify(ids));
  }
}

export async function getOrder(id: string): Promise<Order | undefined> {
  const client = getClient();
  if (client) {
    const raw = await client.get(getOrderKey(id));
    return raw ? JSON.parse(raw) : undefined;
  }
  const raw = mem.get(getOrderKey(id));
  return raw ? JSON.parse(raw) : undefined;
}

export async function getUserOrders(userId: number): Promise<Order[]> {
  const client = getClient();
  let ids: string[];
  if (client) {
    const raw = await client.get(getUserOrdersKey(userId));
    ids = raw ? JSON.parse(raw) : [];
  } else {
    const raw = mem.get(getUserOrdersKey(userId));
    ids = raw ? JSON.parse(raw) : [];
  }
  const orders: Order[] = [];
  for (const id of ids) {
    const order = await getOrder(id);
    if (order) orders.push(order);
  }
  return orders.sort((a, b) => b.timestamp - a.timestamp);
}

export async function updateOrderStatus(id: string, status: Order["status"]): Promise<void> {
  const order = await getOrder(id);
  if (!order) return;
  order.status = status;
  const client = getClient();
  const data = JSON.stringify(order);
  if (client) {
    await client.set(getOrderKey(id), data);
  } else {
    mem.set(getOrderKey(id), data);
  }
}

export function generateOrderId(): string {
  return `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}
