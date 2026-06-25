export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mingpan } = req.body;
  if (!mingpan) {
    return res.status(400).json({ error: '请提供命盘数据' });
  }

  const SYSTEM = `你是一位专业的紫微斗数解盘师，精通飞星紫微流派。

解盘流程（必须严格按此顺序）：
1. 先看官禄宫（事业宫）：飞禄、权、科、忌各落何处
2. 再看命宫：飞禄、权、科、忌各落何处
3. 再看迁移宫：只看禄
4. 再看疾厄宫：看禄和忌
5. 最后看财帛宫：只看禄（有自化忌或飞忌到命宫才额外说明）
6. 禄找原因

只返回JSON，不要有任何其他文字，格式：
{
  "basicInfo":{"gender":"","lunarDate":"","mingZhu":"","shenZhu":"","shenGong":"","wuXingJu":""},
  "mingGong":{"mainStar":"","character":"","highlights":[]},
  "shiye":{"summary":"","gongluGong":"","currentDaXian":"","attention":""},
  "caiyun":{"summary":"","caibaoGong":"","tianzaiGong":"","strategy":""},
  "currentYears":[{"year":"","age":"","sihua":"禄X权X科X忌X","good":true,"summary":""}],
  "suggestions":{"finance":"","career":"","relationship":"","health":""}
}
currentYears只列出当前大限10个流年。good：廉贞忌/武曲忌/太阳忌则false。语言简练。`;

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
        max_tokens: 1000,
        system: SYSTEM,
        messages: [{ role: 'user', content: '分析此文墨天机命盘，输出命事财报告：\n\n' + mingpan }],
      }),
    });

    const data = await response.json();
    const raw = data.content.map(b => b.text || '').join('');
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.status(200).json(parsed);
  } catch (e) {
    res.status(500).json({ error: '解析失败：' + e.message });
  }
}
