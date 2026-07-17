export type Profile = {
  id: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
};

export type Circle = {
  id: string;
  name: string;
  join_code: string;
  created_by: string;
  created_at: string;
};

export type CircleMember = {
  circle_id: string;
  user_id: string;
  joined_at: string;
};

export type LogEntry = {
  id: string;
  circle_id: string;
  user_id: string;
  video_url: string;
  duration_seconds: number;
  created_at: string;
  // joined fields (populated client-side)
  author_username?: string;
  author_avatar_url?: string | null;
};

export type Zip = {
  id: string;
  circle_id: string;
  user_id: string;
  image_url: string;
  created_at: string;
  author_username?: string;
};

export type Comment = {
  id: string;
  log_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author_username?: string;
};
