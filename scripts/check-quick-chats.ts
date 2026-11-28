import { bumpQuickChat, topQuickChats, type QuickChatEntry } from '../src/lib/quick-chats';

const assert = (cond: boolean, label: string) => {
  if (!cond) throw new Error(`quick-chats self-check failed: ${label}`);
};

let list: QuickChatEntry[] = [];
list = bumpQuickChat(list, 'ㅋㅋ', 1);
assert(topQuickChats(list).length === 0, 'sent once is not frequent yet');
list = bumpQuickChat(list, ' ㅋㅋ ', 2);
list = bumpQuickChat(list, '안녕', 3);
list = bumpQuickChat(list, '안녕', 4);
list = bumpQuickChat(list, '안녕', 5);
list = bumpQuickChat(list, '{:d_1:}', 6);
list = bumpQuickChat(list, '{:d_1:}', 7);
assert(JSON.stringify(topQuickChats(list)) === '["안녕","{:d_1:}","ㅋㅋ"]', 'by count, then most recent; trimmed');
assert(bumpQuickChat(list, 'x'.repeat(21), 8) === list, 'long chats are not remembered');
assert(bumpQuickChat(list, '   ', 8) === list, 'blank ignored');

let many: QuickChatEntry[] = [];
for (let i = 0; i < 150; i++) many = bumpQuickChat(many, `c${i}`, i);
assert(many.length === 100 && many[0].text === 'c149' && !many.some((e) => e.text === 'c0'), 'oldest forgotten first');

console.log('quick-chats self-check: ok');
