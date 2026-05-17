/**
 * Slot date rules:
 *  Slot 1 → 1st  – 7th  of month
 *  Slot 2 → 8th  – 14th of month
 *  Slot 3 → 15th – 21st of month
 */

export function getSlotDates(slotNumber, month, year) {
  const windows = {
    1: { startDay: 1,  endDay: 7  },
    2: { startDay: 8,  endDay: 14 },
    3: { startDay: 15, endDay: 21 },
  };

  const w = windows[slotNumber];
  if (!w) throw new Error('Invalid slot number. Must be 1, 2, or 3.');

  // month in JS Date is 0-indexed
  const pickupStart    = new Date(year, month - 1, w.startDay, 0,  0,  0);
  const pickupDeadline = new Date(year, month - 1, w.endDay,   23, 59, 59);

  return { pickupStart, pickupDeadline };
}

export function getAvailableSlots(month, year) {
  const now = new Date();
  const slots = [
    { slotNumber: 1, label: 'Slot 1', startDay: 1,  endDay: 7  },
    { slotNumber: 2, label: 'Slot 2', startDay: 8,  endDay: 14 },
    { slotNumber: 3, label: 'Slot 3', startDay: 15, endDay: 21 },
  ];

  return slots.map(s => {
    const pickupStart    = new Date(year, month - 1, s.startDay, 0,  0,  0);
    const pickupDeadline = new Date(year, month - 1, s.endDay,   23, 59, 59);
    const isExpired      = now > pickupDeadline;
    const isActive       = now >= pickupStart && now <= pickupDeadline;

    return {
      slotNumber:    s.slotNumber,
      label:         s.label,
      pickupStart,
      pickupDeadline,
      isExpired,
      isActive,
      isUpcoming:    now < pickupStart,
    };
  });
}

export async function autoExpireSlots(Slot) {
  const now = new Date();
  const result = await Slot.updateMany(
    {
      status:         { $in: ['Pending', 'Ready'] },
      pickupDeadline: { $lt: now },
    },
    { $set: { status: 'Cancelled', notes: 'Auto-cancelled: pickup deadline passed.' } }
  );
  return result.modifiedCount;
}
