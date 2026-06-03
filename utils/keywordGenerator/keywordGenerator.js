// tfIdf - Term Frequency – Inverse Document Frequency
// tf- Word kitni baar aaya hai ek document me(Jab word bar-bar repeat ho)
// idf-Word kitna rare hai sabhi documents me(Jab word kam documents me mile)
// tfIdf- TF × IDF = Word ki final importance(Jab word frequent bhi ho aur rare bhi)

const natural = require('natural');
const TfIdf = natural.TfIdf;

// Stop words to filter out
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during',
  'is', 'are', 'was', 'were', 'been', 'be', 'have', 'has', 'had', 'do',
  'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might', 'must',
  'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it',
  'we', 'they', 'what', 'which', 'who', 'when', 'where', 'why', 'how'
]);

class KeywordGenerator {
  constructor() {
    this.tfidf = new TfIdf();
  }

  // Preprocess text- lowercase, remove punctuation, filter stop words
  preprocessText(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2 && !STOP_WORDS.has(word));
  }

  // Extract keywords using TF-IDF
  extractTfIdfKeywords(text, allProductTexts = [], topN = 10) {
    const tfidf = new TfIdf();
    
    // Add all product texts to build corpus
    allProductTexts.forEach(doc => tfidf.addDocument(doc));
    
    // Add current product text
    tfidf.addDocument(text);
    
    const keywords = [];
    const docIndex = allProductTexts.length;
    
    tfidf.listTerms(docIndex).forEach((item, index) => {
      if (index < topN && item.tfidf > 0) {
        keywords.push({
          text: item.term,
          strength: item.tfidf,
          source: 'TF-IDF'
        });
      }
    });
    
    return keywords;
  }

  // Extract keywords using RAKE-like algorithm
  extractRakeKeywords(text, topN = 10) {
    const words = this.preprocessText(text);
    const wordFreq = {};
    const wordDegree = {};
    
    // Calculate word frequency and degree
    words.forEach(word => {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
      wordDegree[word] = (wordDegree[word] || 0) + words.length;
    });
    
    // Calculate word scores (degree/frequency)
    const wordScores = {};
    Object.keys(wordFreq).forEach(word => {
      wordScores[word] = wordDegree[word] / wordFreq[word];
    });
    
    // Get phrases (simplified: individual words and bigrams)
    const phrases = new Set([...words]);
    
    // Add bigrams
    for (let i = 0; i < words.length - 1; i++) {
      const bigram = `${words[i]} ${words[i + 1]}`;
      phrases.add(bigram);
    }
    
    // Score phrases
    const phraseScores = [];
    phrases.forEach(phrase => {
      const phraseWords = phrase.split(' ');
      const score = phraseWords.reduce((sum, word) => 
        sum + (wordScores[word] || 0), 0
      );
      
      if (score > 0) {
        phraseScores.push({
          text: phrase,
          strength: score,
          source: 'RAKE'
        });
      }
    });
    
    // Sort by score and return top N
    return phraseScores
      .sort((a, b) => b.strength - a.strength)
      .slice(0, topN);
  }

  // Extract keywords based on frequency
  extractFrequencyKeywords(text, topN = 5) {
    const words = this.preprocessText(text);
    const frequency = {};
    
    words.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });
    
    return Object.entries(frequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([text, freq]) => ({
        text,
        strength: freq,
        source: 'Frequency'
      }));
  }

  // Normalize scores to 0-1 range
  normalizeScores(keywords) {
    if (keywords.length === 0) return keywords;
    
    const maxScore = Math.max(...keywords.map(k => k.strength));
    const minScore = Math.min(...keywords.map(k => k.strength));
    const range = maxScore - minScore || 1;
    
    return keywords.map(k => ({
      ...k,
      strength: (k.strength - minScore) / range
    }));
  }

  // Combine multiple extraction methods
  combineKeywords(keywordSets, topN = 15) {
    const combined = {};
    
    keywordSets.forEach(keywords => {
      keywords.forEach(kw => {
        if (combined[kw.text]) {
          // Average the scores if keyword appears in multiple methods
          combined[kw.text].strength = 
            (combined[kw.text].strength + kw.strength) / 2;
          combined[kw.text].sources.push(kw.source);
        } else {
          combined[kw.text] = {
            ...kw,
            sources: [kw.source]
          };
        }
      });
    });
    
    // Convert to array and sort by strength
    const result = Object.values(combined)
      .map(kw => ({
        text: kw.text,
        strength: kw.strength,
        source: kw.sources.join(', ')
      }))
      .sort((a, b) => b.strength - a.strength)
      .slice(0, topN);
    
    return this.normalizeScores(result);
  }

  // Main method to generate keywords for a product
  async generateKeywords(product, allProducts = []) {
    try {
      // Combine name and description
      const text = `${product.name} ${product.description}`.trim();
      
      if (!text) {
        return [];
      }
      
      // Prepare corpus for TF-IDF
      const allTexts = allProducts.map(p => 
        `${p.name} ${p.description}`.trim()
      );
      
      // Extract using multiple methods
      const tfidfKeywords = this.extractTfIdfKeywords(text, allTexts, 8);
      const rakeKeywords = this.extractRakeKeywords(text, 8);
      const freqKeywords = this.extractFrequencyKeywords(text, 5);
      
      // Combine and return
      const keywords = this.combineKeywords([
        tfidfKeywords,
        rakeKeywords,
        freqKeywords
      ], 12);
      
      // Ensure strength is between 0 and 1
      return keywords.map(k => ({
        ...k,
        strength: Math.max(0, Math.min(1, k.strength))
      }));
      
    } catch (error) {
      console.error('Error generating keywords:', error);
      throw error;
    }
  }

  // Boost keywords based on user behavior
  boostKeywordsWithUserData(keywords, userSearches = [], userClicks = []) {
    const userTermFreq = {};
    
    // Count user search terms
    userSearches.forEach(search => {
      const terms = this.preprocessText(search);
      terms.forEach(term => {
        userTermFreq[term] = (userTermFreq[term] || 0) + 1;
      });
    });
    
    // Count terms in clicked products
    userClicks.forEach(click => {
      const terms = this.preprocessText(click);
      terms.forEach(term => {
        userTermFreq[term] = (userTermFreq[term] || 0) + 0.5;
      });
    });
    
    // Normalize user frequencies
    const maxUserFreq = Math.max(...Object.values(userTermFreq), 1);
    
    // Boost keyword strengths
    return keywords.map(kw => {
      const userScore = (userTermFreq[kw.text] || 0) / maxUserFreq;
      const boostedStrength = 0.7 * kw.strength + 0.3 * userScore;
      
      return {
        ...kw,
        strength: Math.max(0, Math.min(1, boostedStrength))
      };
    });
  }
}

module.exports = KeywordGenerator;