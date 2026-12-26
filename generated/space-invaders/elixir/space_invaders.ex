Code.require_file("interop.ex", __DIR__)

defmodule SpaceInvaders do
  # Each function is a macro, so that a call carries the line of the code that makes it.

  defmacro move_left() do
    quote do
      Interop.exec("move_left", unquote(__CALLER__.line), [])
      :ok
    end
  end

  defmacro move_right() do
    quote do
      Interop.exec("move_right", unquote(__CALLER__.line), [])
      :ok
    end
  end

  defmacro shoot() do
    quote do
      Interop.exec("shoot", unquote(__CALLER__.line), [])
      :ok
    end
  end

  defmacro alien_above?() do
    quote do
      Interop.exec("is_alien_above", unquote(__CALLER__.line), []) == "true"
    end
  end
end
