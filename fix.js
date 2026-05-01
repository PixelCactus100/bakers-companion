const fs = require('fs');
const file = 'c:\\Users\\Lauren Miller\\Desktop\\AntiGravity\\Baking App\\js\\planner.js';
let content = fs.readFileSync(file, 'utf8');

// Undo the bad injection at the bottom:
const badSnippet = '                                 ${h.miscRevenue > 0 ? `<div style="font-size: 0.8rem; font-weight: 600; color: var(--clr-primary); margin-top: 0.5rem; border-top: 1px dashed var(--clr-border); padding-top: 0.5rem;">+ $${h.miscRevenue.toFixed(2)} in Tips/Misc</div>` : \'\'}\r\n                                 </details>';
content = content.replace(badSnippet, '                                 </details>');

// Inject into the correct spot
const targetSnippet = '                                 </ul>\r\n                                 \r\n                                 ${h.requirements ? `';
const correctSnippet = '                                 </ul>\r\n                                 \r\n                                 ${h.miscRevenue > 0 ? `<div style="font-size: 0.8rem; font-weight: 600; color: var(--clr-primary); margin-top: 0.5rem; border-top: 1px dashed var(--clr-border); padding-top: 0.5rem;">+ $${h.miscRevenue.toFixed(2)} in Tips/Misc</div>` : \'\'}\r\n                                 \r\n                                 ${h.requirements ? `';

content = content.replace(targetSnippet, correctSnippet);

fs.writeFileSync(file, content);
console.log("Done");
