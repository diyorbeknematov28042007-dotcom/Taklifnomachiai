import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { invitationData } from '../shared/invitations.js';
import { validGiftNumber, formatGiftNumber, withoutGift } from '../shared/wedding-gift.js';
import { storeGift, readGift } from '../server/wedding-gift.js';
import { sampleCatalog } from '../src/templates/sampleCatalog.js';
import { frames } from '../src/templates/frames.js';

const testGift = { cardNumber:'0000 0000 0000 0012', cardOwner:'  Test   User  ' };
const clear = { cardNumber:'0000000000000012', cardOwner:'Test User' };
test('all invitations have four local decorations, winter is framed in snowy fir', () => {
  assert.deepEqual(Object.keys(frames).sort(), sampleCatalog.map(t => t.id).sort());
  for (const [id, corners] of Object.entries(frames)) {
    assert.equal(corners.length, 4, id);
    for (const art of corners) assert.ok(statSync(new URL('../public/media/trims/'+art+'.webp', import.meta.url)).size > 0);
  }
  assert.deepEqual(frames.w25, Array(4).fill('fir'));
});

test('only weddings accept an optional receiving number, and no extra fields', () => {
  for (const {category,id} of sampleCatalog) {
    const data = invitationData(category, { ...testGift, giftBox:'invalid', cvv:'no', validThru:'no' },id);
    assert.deepEqual(data, category === 'wedding' ? clear : {},id);
    assert.deepEqual(invitationData(category, { cardOwner:'Test' },id), {});
    assert.deepEqual(invitationData(category, {},id), {});
  }
  for (const value of ['000', '0000000000000000', 'abcdefg000000012', '00000000000000001', {}, 12]) {
    assert.equal(validGiftNumber(value), false);
    assert.equal(invitationData('wedding',{cardNumber:value},'w25'), null);
  }
  assert.equal(formatGiftNumber(clear.cardNumber),testGift.cardNumber);
  assert.deepEqual(withoutGift({...testGift, mainText:'Letter'}),{mainText:'Letter'});
});

test('gift is sealed at rest, bound to invitation, and omitted from lists', () => {
  const prev = process.env.WEDDING_GIFT_SECRET;
  process.env.WEDDING_GIFT_SECRET = randomBytes(32).toString('base64');
  try {
    const uid='example1';
    const data=storeGift(uid,{...testGift,groomName:'Ali'});
    const row={uid,category:'wedding',data};
    const text=JSON.stringify(data);
    assert.ok(data.giftBox && !text.includes('Test') && !text.includes(clear.cardNumber));
    assert.notEqual(data.giftBox,storeGift(uid,testGift).giftBox);
    assert.deepEqual(readGift(row).data,{groomName:'Ali'});
    assert.deepEqual(readGift(row,{edit:true}).data,{groomName:'Ali', ...clear});
    const guest = readGift(row,{guest:true});
    assert.equal(guest.uid,undefined);
    assert.deepEqual(guest.data,{groomName:'Ali', ...clear});
    assert.deepEqual(readGift({...row,uid:'example2'},{guest:true}).data,{groomName:'Ali'});
    assert.deepEqual(readGift({...row,category:'love'},{guest:true}).data,{groomName:'Ali'});
    assert.deepEqual(storeGift(uid, {mainText:'Hello'}),{mainText:'Hello'});
  } finally {
    if (prev === undefined) delete process.env.WEDDING_GIFT_SECRET;
    else process.env.WEDDING_GIFT_SECRET=prev;
  }
});
