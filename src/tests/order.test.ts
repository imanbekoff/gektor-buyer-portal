import { describe, it, expect } from 'vitest';
import { order, money, scenarios } from '../data/order';

describe('Заявка 853933', () => {
  it('содержит десять позиций с уникальными последовательными идентификаторами', () => {
    expect(order.items).toHaveLength(10);
    expect(order.items.map(item => item.id)).toEqual([1,2,3,4,5,6,7,8,9,10]);
    expect(order.items.every(item => item.clientName.length > 0 && item.quantity > 0)).toBe(true);
  });
  it('содержит девять подобранных позиций, одну ожидающую и корректный предварительный итог', () => {
    expect(order.items.filter(item => item.status === 'matched')).toHaveLength(9);
    expect(order.items.filter(item => item.status === 'pending')).toHaveLength(1);
    expect(order.items.reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0)).toBe(13_178_600);
    expect(money(order.totalKopecks)).toBe('131 786 ₽');
  });
  it('не трактует отсутствующую цену как нулевую и сохраняет денежные копейки', () => {
    const pending = order.items.find(item => item.status === 'pending')!;
    expect(pending.unitPriceKopecks).toBeNull();
    expect(pending.lineTotalKopecks).toBeNull();
    expect(money(null)).toBe('—');
    expect(money(203_800)).toBe('2 038 ₽');
  });
  it('разделяет статус оплаты и сохраняет пять демонстрационных сценариев', () => {
    expect(scenarios.actual.payment).toBe('unpaid');
    expect(scenarios.shipping.payment).toBe('paid');
    expect(Object.keys(scenarios)).toHaveLength(5);
    for (const state of Object.values(scenarios)) expect(state.processed).toBeLessThanOrEqual(10);
  });
});
