const DEFAULT_ROOMS = [
  "101",
  "102",
  "103",
  "104",
  "105",
  "106",
  "107",
  "108",
  "109",
  "110",
  "111",
  "112",
];

function parseRooms(envValue: string | undefined): string[] {
  if (!envValue) return DEFAULT_ROOMS;
  const rooms = envValue
    .split(",")
    .map((room) => room.trim())
    .filter(Boolean);
  return rooms.length > 0 ? rooms : DEFAULT_ROOMS;
}

export const BASE_ROOMS = parseRooms(process.env.ROOMS);

export const HOTEL_NAME = process.env.NEXT_PUBLIC_HOTEL_NAME || "Rajdhani Hotel";
