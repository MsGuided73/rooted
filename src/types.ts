export interface Passage {
  reference: string;
  text: string;
  explanation: string;
}

export interface Activity {
  title: string;
  description: string;
  duration: string;
}

export interface StudyGuideResponse {
  passages: Passage[];
  activities: Activity[];
}

export interface HistoryItem {
  id: string;
  topic: string;
  age: number;
  timestamp: number;
  guide: StudyGuideResponse;
}
