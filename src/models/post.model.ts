export interface PostRecord {
  id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: string;
}

export interface CreatePostData {
  user_id: number;
  title: string;
  content: string;
  created_at?: string;
}

export interface UserPostJoinRecord {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  post_id: number | null;
  post_title: string | null;
  post_content: string | null;
  post_created_at: string | null;
}
