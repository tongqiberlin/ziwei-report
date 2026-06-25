
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { mingpan } = req.body;
  if (!mingpan) {
    return res.status(400).json({ error: '请提供命盘数据' });
  }
  const SYSTEM = `你是紫微斗数解盘程序。你只能输出JSON，不能输出任何其他文字。

解盘流程：
1. 先看官禄宫：飞禄、权、科、忌各落何处
2. 再看命宫：飞禄、权、科、忌各落何处
3. 再看迁移宫：只看禄
4. 再看疾厄宫：看禄和忌
5. 最后看财帛宫：只看禄（有自化忌或飞忌到命宫才额外说明）

严格只返回如下JSON格式，第一个字符必须是{，最后一个字符必须是}：
{"basicInfo":{"gender":"","lunarDate":"","mingZhu":"","shenZhu":"","shenGong":"","wuXingJu":""},"mingGong":{"mainStar":"","character":"","highlights":[]},"shiye":{"summary":"","gongluGong":"","currentDaXian":"","attention":""},"caiyun":{"summary":"","caibaoGong":"","tianzaiGong":"","strategy":""},"currentYears":[{"year":"","age":"","sihua":"禄X权X科X忌X","good":true,"summary":""}],"suggestions":{"finance":"","career":"","relationship":"","health":""}}`;
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 2000,
        system: SYSTEM,
        messages: [{ role: 'user', content: '分析此命盘：\n\n' + mingpan }],
      }),
    });
    const data = await response.json();
    const raw = data.content.map(b => b.text || '').join('');
const match = raw.match(/\{[\s\S]*\}/);
if (!match) throw new Error('未找到有效JSON');
let jsonStr = match[0];
jsonStr = jsonStr.replace(/[\u201c\u201d\u2018\u2019]/g, '"');
jsonStr = jsonStr.replace(/，/g, ',').replace(/：/g, ':');
const parsed = JSON.parse(jsonStr);
res.status(200).json(parsed);
  } catch (e) {
    res.status(500).json({ error: '解析失败：' + e.message });
  }
}
