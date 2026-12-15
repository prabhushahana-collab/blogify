import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { BLOG_CATEGORIES, type BlogCategory, type PostStatus } from '../types.ts';

export interface IPostDocument extends Document {
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  coverImage: string;
  category: BlogCategory;
  tags: string[];
  authorId: Types.ObjectId;
  status: PostStatus;
  views: number;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PostSchema = new Schema<IPostDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 180,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 320,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      minlength: 20,
    },
    coverImage: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: [...BLOG_CATEGORIES],
      required: true,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

PostSchema.index({ title: 'text', subtitle: 'text', content: 'text', tags: 'text' });
PostSchema.index({ status: 1, createdAt: -1 });
PostSchema.index({ status: 1, views: -1 });

export const PostModel =
  (mongoose.models.Post as mongoose.Model<IPostDocument>) ||
  mongoose.model<IPostDocument>('Post', PostSchema);
