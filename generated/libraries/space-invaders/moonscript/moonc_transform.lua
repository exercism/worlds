-- MoonScript returns a function's last expression, and Lua runs `return move()` as a tail call,
-- which drops the calling function's frame, so interop.moon would find the wrong line for the call.
-- `return select(1, move())` returns the same values and keeps the frame.
local statements = require("moonscript.compile.statement")
local compile_return = statements["return"]

statements["return"] = function(self, node)
  local value = node[2]
  if type(value) == "table" and value[1] == "chain" and value[#value][1] == "call" then
    return self:line("return select(1, ", self:value(value), ")")
  end
  return compile_return(self, node)
end

return function(tree)
  return tree
end
