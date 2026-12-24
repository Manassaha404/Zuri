// Shared local UI types for Quick Notes vault components

export interface QuickNoteItem {
  noteId: string;
  title: string;
  content: string;
  tags: string[];
  titleIv: string;
  contentIv: string;
  tagsIv: string;
  keyVersion: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  decryptionError?: boolean;
}

export interface QuickNoteFormValues {
  title: string;
  content: string;
  tags: string[];
}
