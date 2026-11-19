# Migration history

The earlier C# HR simulator was retired. Its HTTP routes, pages, stores,
procedural rules and empty tables were removed in the guild refactor.
See [architecture](ARCHITECTURE.md) and [Supabase](SUPABASE.md) for current details.
Existing migration versions 1-3 stay recorded. New installations create only
guild/account/catalog tables using version 4.
