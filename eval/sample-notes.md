# REST APIs

REST APIs expose resources as URLs and use HTTP verbs to act on them. GET reads a resource, POST creates one, PUT replaces it and DELETE removes it. REST services are stateless, so every request must carry all the information the server needs, such as an authorization token.

# GraphQL

GraphQL exposes a single endpoint and a typed schema. Clients send a query describing exactly the fields they need, which avoids over-fetching and under-fetching. Mutations change data, and resolvers are the functions that fetch the value for each field in the schema.

# Database indexes

A database index is a data structure, usually a B-tree, that lets the database locate rows without scanning the whole table. Indexes make reads faster but slow down writes and use extra storage, because every insert or update must also maintain the index.

# SQL versus NoSQL

Relational databases such as MySQL store data in tables with fixed schemas and support joins and ACID transactions. Document databases such as MongoDB store flexible JSON-like documents, which suits data whose shape changes often and scales out horizontally with sharding.

# JSON Web Tokens

A JSON Web Token has three parts: a header, a payload and a signature. The server signs the token with a secret key after login. On later requests the client sends the token in the Authorization header and the server verifies the signature, so it does not need to store a session.

# Docker

Docker packages an application together with its dependencies into a container image. A container runs the image in an isolated process, so the application behaves the same on a laptop, a CI runner and a cloud server. A Dockerfile lists the steps that build the image.

# Git branching

Git tracks changes as commits. A branch is a movable pointer to a commit, which lets developers work on a feature in isolation. A pull request asks teammates to review the branch before it is merged into main.

# Continuous integration

Continuous integration runs the build and automated tests on every push. A CI pipeline catches broken code early, because a failing test blocks the merge. Continuous deployment then ships passing builds automatically.
