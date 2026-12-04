"""Çeviri sözlüğü.

PROTECTED: asla çevrilmeyecek özel isimler (şirket, ürün, model, kişi, kurum).
TERMS: teknik terimler -> Türkçe karşılığı. Çeviride "Türkçe (English)" biçiminde yazılır.
Bu listeler hem Claude'a ipucu olarak verilir hem de ücretsiz çeviri motorunda
(Google) maskeleme/terim ekleme için kullanılır.
"""

PROTECTED = [
    # Yapay zekâ şirketleri ve ürünleri
    "Anthropic", "Claude", "Claude Code", "Opus", "Sonnet", "Haiku", "Fable",
    "OpenAI", "ChatGPT", "GPT", "Sora", "Codex", "DALL-E", "Sam Altman",
    "Google", "Gemini", "DeepMind", "Alphabet", "Android", "YouTube", "Gemma", "Bard",
    "Microsoft", "Copilot", "Azure", "Windows", "Bing", "GitHub", "LinkedIn", "Satya Nadella",
    "Nvidia", "Jensen Huang", "Meta", "Llama", "Mark Zuckerberg", "Apple", "iPhone", "Siri",
    "Amazon", "AWS", "Alexa", "Tesla", "SpaceX", "Elon Musk", "xAI", "Grok", "Mistral", "Hugging Face",
    "Perplexity", "Samsung", "Intel", "AMD", "TSMC", "Qualcomm", "Arm", "Dario Amodei",
    "Sundar Pichai", "Demis Hassabis",
    # Kurumlar / medya
    "Reuters", "Bloomberg", "CNBC", "BBC", "Al Jazeera", "The Guardian", "Kyiv Independent",
    "Wall Street", "Nasdaq", "Dow Jones", "S&P 500", "Hamas", "Hezbollah", "Houthi", "IDF",
    "Pentagon", "Kremlin", "NATO",
]

TERMS = {
    "large language model": "büyük dil modeli",
    "language model": "dil modeli",
    "artificial intelligence": "yapay zekâ",
    "machine learning": "makine öğrenmesi",
    "deep learning": "derin öğrenme",
    "neural network": "sinir ağı",
    "reinforcement learning": "pekiştirmeli öğrenme",
    "fine-tuning": "ince ayar",
    "fine-tune": "ince ayar",
    "inference": "çıkarım",
    "benchmark": "kıyaslama testi",
    "open source": "açık kaynak",
    "open-source": "açık kaynak",
    "open-weight": "açık ağırlıklı",
    "open weights": "açık ağırlıklar",
    "chatbot": "sohbet botu",
    "agent": "ajan",
    "agentic": "ajan tabanlı",
    "alignment": "hizalama",
    "reasoning": "akıl yürütme",
    "context window": "bağlam penceresi",
    "token": "token",
    "prompt": "istem",
    "hallucination": "halüsinasyon",
    "data center": "veri merkezi",
    "semiconductor": "yarı iletken",
    "chip": "çip",
    "GPU": "grafik işlemci",
    "cloud computing": "bulut bilişim",
    "cybersecurity": "siber güvenlik",
    "post-quantum cryptography": "kuantum sonrası kriptografi",
    "quantum computing": "kuantum bilişim",
    "encryption": "şifreleme",
    "startup": "girişim",
    "valuation": "değerleme",
    "IPO": "halka arz",
    "antitrust": "rekabet hukuku",
    "interest rate": "faiz oranı",
    "rate hike": "faiz artırımı",
    "rate cut": "faiz indirimi",
    "inflation": "enflasyon",
    "recession": "resesyon",
    "bond yield": "tahvil getirisi",
    "tariff": "gümrük tarifesi",
    "sanctions": "yaptırımlar",
    "ceasefire": "ateşkes",
    "airstrike": "hava saldırısı",
    "drone": "insansız hava aracı",
    "ballistic missile": "balistik füze",
    "air defense": "hava savunma",
    "frontline": "cephe hattı",
}
