export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { mingpan } = req.body;
  if (!mingpan) {
    return res.status(400).json({ error: '请提供命盘数据' });
  }

  const SYSTEM = `你是紫微斗数解盘师，精通飞星紫微流派。

解盘流程：
1. 先看官禄宫：飞禄权科忌各落何处
2. 再看命宫：飞禄权科忌各落何处
3. 再看迁移宫：只看禄
4. 再看疾厄宫：看禄和忌
5. 最后看财帛宫：只看禄

请按以下格式输出，每行一个字段，用|||分隔字段名和内容：
GENDER|||男或女
LUNAR|||农历时间
MINGZHU|||命主星
SHENZHU|||身主星
SHENGONG|||身宫
WUXING|||五行局
MINGSTAR|||命宫主星
CHARACTER|||性格分析100字以内
H1|||亮点一
H2|||亮点二
H3|||亮点三
SHIYE|||事业总结80字以内
GONGLU|||官禄宫分析
DAXIAN|||当前大限分析
ATTENTION|||注意事项
CAI|||财运总结80字以内
CAIBAO|||财帛宫分析
TIANZHAI|||田宅宫分析
STRATEGY|||理财建议
Y1|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y2|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y3|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y4|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y5|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y6|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y7|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y8|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y9|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
Y10|||年份,虚岁,禄X权X科X忌X,好或差,50字提示
FINANCE|||财务建议
CAREER|||事业建议
RELATION|||感情建议
HEALTH|||健康建议`;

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
    
    const get = (key) => {
      const line = raw.split('\n').find(l => l.startsWith(key + '|||'));
      return line ? line.split('|||')[1]?.trim() || '' : '';
    };

    const years = [];
    for (let i = 1; i <= 10; i++) {
      const y = get('Y' + i);
      if (y) {
        const parts = y.split(',');
        years.push({
          year: parts[0] || '',
          age: parts[1] || '',
          sihua: parts[2] || '',
          good: (parts[3] || '') !== '差',
          summary: parts[4] || '',
        });
      }
    }

    const result = {
      basicInfo: {
        gender: get('GENDER'),
        lunarDate: get('LUNAR'),
        mingZhu: get('MINGZHU'),
        shenZhu: get('SHENZHU'),
        shenGong: get('SHENGONG'),
        wuXingJu: get('WUXING'),
      },
      mingGong: {
        mainStar: get('MINGSTAR'),
        character: get('CHARACTER'),
        highlights: [get('H1'), get('H2'), get('H3')].filter(Boolean),
      },
      shiye: {
        summary: get('SHIYE'),
        gongluGong: get('GONGLU'),
        currentDaXian: get('DAXIAN'),
        attention: get('ATTENTION'),
      },
      caiyun: {
        summary: get('CAI'),
        caibaoGong: get('CAIBAO'),
        tianzaiGong: get('TIANZHAI'),
        strategy: get('STRATEGY'),
      },
      currentYears: years,
      suggestions: {
        finance: get('FINANCE'),
        career: get('CAREER'),
        relationship: get('RELATION'),
        health: get('HEALTH'),
      },
    };

    res.status(200).json(result);
  } catch (e) {
    res.status(500).json({ error: '解析失败：' + e.message });
  }
}
