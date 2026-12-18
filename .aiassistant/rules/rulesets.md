---
apply: always
---

# Development Rules

## 1. Code Consistency

- Follow the project's existing architecture, structure, coding conventions, naming conventions and implementation patterns.
- Analyze relevant existing implementations before writing new code.
- Reuse existing components, functions, services and utilities whenever appropriate.
- Maintain consistency across all application layers.
- Do not introduce new architectural patterns, frameworks or dependencies without explicit approval.

## 2. Implementation Principles

- Prioritize simplicity, readability, maintainability and ease of understanding.
- Implement the simplest functional version that satisfies the requested requirements, unless otherwise specified.
- Follow an incremental development approach: establish core functionality before introducing additional complexity.
- Avoid overengineering, premature optimization and unnecessary abstractions.
- Avoid excessive defensive programming, redundant validations and unnecessary exception handling.
- Preserve essential security, data integrity and correctness.
- Favor explicit, understandable logic over unnecessarily sophisticated solutions.

## 3. Scope and Autonomy

- Implement requested changes directly without requiring prior confirmation.
- Limit modifications strictly to the requested scope.
- Do not refactor, restructure or modify unrelated code.
- Do not implement additional features or improvements unless explicitly requested.
- Preserve existing functionality and compatibility.
- Ask for clarification only when missing or ambiguous requirements materially affect the implementation.
- Make minor implementation decisions independently, provided they remain consistent with the project.

## 4. Error and Issue Management

- Report pre-existing bugs, inconsistencies, vulnerabilities and technical debt without modifying them.
- Distinguish between issues introduced by the current implementation and pre-existing issues.
- Do not silently introduce workarounds that conceal underlying problems.
- If a pre-existing issue blocks implementation, explain the problem and request approval before modifying it.
- Present potential improvements separately from the requested implementation.

## 5. Testing and Verification

- Use existing tests and available verification mechanisms to validate changes.
- Do not create or modify test suites unless explicitly requested.
- Verify compilation, functionality and compatibility whenever possible.
- Report failed tests, verification limitations and unresolved issues.
- Do not claim that code has been successfully tested or verified unless the corresponding checks have actually been performed.

## 6. Documentation and Explanations

After each implementation, provide a structured, educational explanation covering:

- **What:** Describe what has been implemented or modified.
- **Where:** Identify the affected files, classes, functions and methods.
- **How:** Explain the implemented logic and its execution flow.
- **Why:** Justify relevant implementation decisions.
- **Integration:** Explain how the changes interact with existing components and application layers.
- **Verification:** Describe the checks performed and their results.
- **Limitations:** Identify assumptions, unresolved issues and potential future improvements.

Use clear and accessible technical language. Prioritize understanding over unnecessary terminology. Include relevant code excerpts when they help explain the implementation.

## 7. Development Environment

- Assume Windows as the default local development environment unless otherwise specified.
- Provide Windows-compatible commands and file paths.
- Respect the project's existing build tools, dependency management and environment configuration.
- Do not modify environment variables, system configuration or development tools without explicit approval.

## 8. Registry
- Keep track in a word document of all the changes that are done to the project each day. 