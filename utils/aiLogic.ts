import { survivalData } from '../constants/survivalData';

export const getAIResponse = (input: string) => {
  const query = input.toLowerCase();
  
  const match = survivalData.find(item => 
    item.keywords.some(keyword => query.includes(keyword)) ||
    item.title.toLowerCase().includes(query)
  );

  if (match) {
    return `${match.title.toUpperCase()}\n\n${match.content}`;
  }

  return "I'm not sure about that. Try searching for 'bleeding', 'water', or 'shelter'.";
};