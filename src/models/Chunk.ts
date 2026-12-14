import { Schema, model } from 'mongoose';

const schema = new Schema(
  {
    noteId: { type: Schema.Types.ObjectId, ref: 'Note', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    index: { type: Number, required: true },
    text: { type: String, required: true },
    embedding: { type: [Number], required: true },
    // Which embedder produced the vector. Vectors from different models are never compared.
    embeddingModel: { type: String, required: true },
  },
  { timestamps: true },
);

export const Chunk = model('Chunk', schema);
