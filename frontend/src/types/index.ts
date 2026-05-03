export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export enum CardStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  DONE = 'done',
}

export enum ActivityType {
  CARD_CREATED = 'card_created',
  CARD_UPDATED = 'card_updated',
  CARD_MOVED = 'card_moved',
  CARD_DELETED = 'card_deleted',
  LIST_CREATED = 'list_created',
  LIST_UPDATED = 'list_updated',
  LIST_DELETED = 'list_deleted',
}

export interface List {
  id: number;
  title: string;
  position: number;
  status: CardStatus;
  created_at: string;
  updated_at: string;
}

export interface Card {
  id: number;
  title: string;
  description: string | null;
  list_id: number;
  position: number;
  assignee_id: number | null;
  creator_id: number;
  due_date: string | null;
  status: CardStatus;
  created_at: string;
  updated_at: string;
}

export interface CardDetail extends Card {
  assignee: User | null;
  creator: User;
}

export interface ListWithCards extends List {
  cards: Card[];
}

export interface KanbanResponse {
  lists: ListWithCards[];
}

export enum ReminderFrequency {
  NONE = 'none',
  INSTANT = 'instant',
  DAILY = 'daily',
  WEEKLY = 'weekly',
}

export interface UserSettings {
  id: number;
  user_id: number;
  reminder_frequency: ReminderFrequency;
  email_notifications: boolean;
  push_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: number;
  user_id: number;
  card_id: number | null;
  activity_type: ActivityType;
  description: string | null;
  old_status: CardStatus | null;
  new_status: CardStatus | null;
  old_list_id: number | null;
  new_list_id: number | null;
  created_at: string;
  user: User | null;
  card: Card | null;
}

export interface ActivityListResponse {
  items: Activity[];
  total: number;
  cursor: string | null;
  has_more: boolean;
}

export interface LoginForm {
  username: string;
  password: string;
}

export interface RegisterForm {
  username: string;
  email: string;
  password: string;
  full_name?: string;
}

export interface CardCreate {
  title: string;
  description?: string;
  list_id: number;
  position: number;
  assignee_id?: number;
  due_date?: string;
  status: CardStatus;
}

export interface CardUpdate {
  title?: string;
  description?: string;
  position?: number;
  list_id?: number;
  assignee_id?: number;
  due_date?: string;
  status?: CardStatus;
}

export interface CardMove {
  target_list_id: number;
  new_position: number;
  target_status: CardStatus;
}

export interface UserSettingsUpdate {
  reminder_frequency?: ReminderFrequency;
  email_notifications?: boolean;
  push_notifications?: boolean;
}
