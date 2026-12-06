const ERROR_DB = [
      {
        keyword: "NullPointerException",
        meaning: "The program tried to use a variable or object that is completely empty (null).",
        solution: "Check which variable is empty before calling a method on it, and make sure it gets a valid value first."
      },
      {
        keyword: "Failed to compile",
        meaning: "Your project could not be built into a working app because of one or more code mistakes.",
        solution: "Look closely at the file name and line number shown near this error to fix the broken code."
      },
      {
        keyword: "OutOfMemoryError",
        meaning: "The application ran out of available RAM memory while trying to process data.",
        solution: "Close unused programs, process large files in smaller pieces, or increase your app's memory limit."
      },
      {
        keyword: "NetworkError",
        meaning: "The app failed to send or receive data over the internet or local network.",
        solution: "Check your internet connection, confirm the server URL is right, and make sure the server is online."
      },
      {
        keyword: "404",
        meaning: "Not Found — the webpage, file, or API link you requested does not exist on the server.",
        solution: "Double-check the spelling of the URL, file path, or API route to make sure it matches the server."
      },
      {
        keyword: "500",
        meaning: "Internal Server Error — something crashed or broke on the backend server.",
        solution: "Inspect the server's backend logs for the exact crash cause, since the problem is on the server side."
      },
      {
        keyword: "SyntaxError",
        meaning: "There is a grammar mistake in your code, such as a missing bracket, quote, or comma.",
        solution: "Check the exact line mentioned in the error for unclosed parentheses (), brackets {}, or typos."
      },
      {
        keyword: "Module not found",
        meaning: "Your code is trying to load a package or file that is missing from the project.",
        solution: "Install the missing library (e.g., run npm install or pip install) or fix the import file path."
      },
      {
        keyword: "Permission denied",
        meaning: "Your program does not have security permission to read, edit, or run a file or folder.",
        solution: "Check the folder/file permissions, run with proper user rights, or save files in an allowed folder."
      },
      {
        keyword: "Connection refused",
        meaning: "The target server or database actively blocked the connection because it is not running or listening.",
        solution: "Start the backend server or database service and verify you are connecting to the right port number."
      }
    ];
