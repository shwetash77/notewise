export const typeDefs = `#graphql
  type User {
    id: ID!
    email: String!
  }

  type Note {
    id: ID!
    title: String!
    chunkCount: Int!
    createdAt: String!
    "Full text. Only populated when fetching a single note."
    content: String
  }

  type Source {
    noteId: ID!
    noteTitle: String!
    chunkIndex: Int!
    text: String!
    "Cosine similarity between the question and this passage (higher is closer)."
    score: Float!
  }

  type Answer {
    answer: String!
    sources: [Source!]!
    "True when the LLM was unavailable and raw passages were returned instead."
    usedFallback: Boolean!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Query {
    me: User!
    notes: [Note!]!
    note(id: ID!): Note!
    askQuestion(question: String!, noteIds: [ID!], topK: Int): Answer!
  }

  type Mutation {
    register(email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createNote(title: String!, content: String!): Note!
    deleteNote(id: ID!): Boolean!
  }
`;
