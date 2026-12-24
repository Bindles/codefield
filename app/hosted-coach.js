export const hostedCoachProviders = [
  {id: 'nemotron', label: 'NVIDIA Nemotron · hosted', kind: 'openai', baseUrl: 'https://integrate.api.nvidia.com/v1',
    model: 'nvidia/nemotron-3.5-lightning-30b-a3b', keyUrl: 'https://build.nvidia.com/', bridge: true,
    note: 'Uses the running Codefield server to connect to NVIDIA’s hosted API.'},
  {id: 'qwen', label: 'Alibaba Qwen · hosted', kind: 'openai', baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    model: 'qwen3.7-plus', keyUrl: 'https://www.alibabacloud.com/help/en/model-studio/get-api-key', editableBase: true,
    note: 'Use your Alibaba Model Studio workspace address if your key is scoped to a region.'},
  {id: 'luna', label: 'OpenAI GPT-6 Luna · hosted', kind: 'openai', baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-6-luna', keyUrl: 'https://platform.openai.com/api-keys',
    note: 'Uses an OpenAI API key. GPT-6 Luna also powers JetBrains Junie Lite.'}
];

export const hostedCoachProvider = id => hostedCoachProviders.find(provider => provider.id === id);
